const Razorpay = require('razorpay');
const { validatePaymentVerification } = require('razorpay/dist/utils/razorpay-utils');

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch {
      return Promise.reject(new Error('Invalid JSON payload'));
    }
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function resolveCredentials(body = {}) {
  const envKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const envKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return {
    keyId: (body.keyId || '').trim() || envKeyId,
    keySecret: (body.keySecret || '').trim() || envKeySecret,
  };
}

function createSdkClient(keyId, keySecret) {
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

async function handleCreateOrder(req, res) {
  try {
    const body = await readJsonBody(req);
    const amountPaise = Math.round(Number(body.amount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return sendJson(res, 400, { error: 'Amount must be at least ₹1.00 (100 paise).' });
    }

    const currency = (body.currency || 'INR').toUpperCase();
    const receipt = body.receipt || `rcpt_${Date.now()}`;
    const notes = body.notes && typeof body.notes === 'object' ? body.notes : {};
    const { keyId, keySecret } = resolveCredentials(body);

    if (!keyId) {
      return sendJson(res, 400, { error: 'Razorpay Key ID (rzp_test_...) is required.' });
    }

    if (keyId && keySecret) {
      const rzp = createSdkClient(keyId, keySecret);
      const orderPayload = {
        amount: amountPaise,
        currency,
        receipt,
        notes,
      };

      if (body.magicCheckout) {
        const items = Array.isArray(body.lineItems) && body.lineItems.length > 0
          ? body.lineItems
          : [
              {
                sku: 'DEMO-ITEM-01',
                variant_id: 'VAR-DEFAULT',
                name: 'Demo Product',
                description: 'Standard Demo Item',
                offer_price: amountPaise,
                price: amountPaise,
                quantity: 1,
                type: 'physical',
              },
            ];
        orderPayload.line_items_total = amountPaise;
        orderPayload.line_items = items;
        if (body.codFee !== undefined && body.codFee !== null && body.codFee !== '') {
          const codFeePaise = Math.round(Number(body.codFee) * 100);
          if (Number.isFinite(codFeePaise) && codFeePaise >= 0) {
            orderPayload.cod_fee = codFeePaise;
          }
        }
        if (body.customerDetails && typeof body.customerDetails === 'object') {
          orderPayload.customer_details = body.customerDetails;
        }
      }

      const order = await rzp.orders.create(orderPayload);
      return sendJson(res, 200, {
        mode: 'razorpay_sdk',
        checkoutType: body.magicCheckout ? 'magic' : 'standard',
        order,
      });
    }

    return sendJson(res, 200, {
      mode: 'client_only',
      order: {
        id: null,
        amount: amountPaise,
        currency,
        receipt,
        notes,
        note: 'Key Secret not provided; Checkout will open without a server-created order_id.',
      },
    });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    const description = err.error?.description || err.message || 'Failed to create order via Razorpay SDK';
    return sendJson(res, statusCode, {
      mode: 'razorpay_sdk',
      error: description,
      raw: err.error || err,
    });
  }
}

async function handleVerifyPayment(req, res) {
  try {
    const body = await readJsonBody(req);
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body;
    const { keyId, keySecret } = resolveCredentials(body);

    if (!keySecret) {
      return sendJson(res, 200, {
        verified: null,
        mode: 'client_only',
        message: 'Key Secret not provided; SDK signature verification skipped.',
        payload: {
          razorpay_order_id: razorpay_order_id || null,
          razorpay_payment_id,
          razorpay_signature: razorpay_signature || null,
        },
        verified_at: new Date().toISOString(),
      });
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return sendJson(res, 400, {
        verified: false,
        error: 'Missing razorpay_order_id, razorpay_payment_id, or razorpay_signature.',
      });
    }

    const isValid = validatePaymentVerification(
      { order_id: razorpay_order_id, payment_id: razorpay_payment_id },
      razorpay_signature,
      keySecret
    );

    let paymentDetails = null;
    let orderDetails = null;
    if (isValid && keyId && keySecret) {
      try {
        const rzp = createSdkClient(keyId, keySecret);
        const [paymentRes, orderRes] = await Promise.all([
          rzp.payments.fetch(razorpay_payment_id).catch((e) => ({
            fetch_error: e.error?.description || e.message,
          })),
          rzp.orders.fetch(razorpay_order_id).catch((e) => ({
            fetch_error: e.error?.description || e.message,
          })),
        ]);
        paymentDetails = paymentRes;
        orderDetails = orderRes;
      } catch (fetchErr) {
        paymentDetails = { fetch_error: fetchErr.error?.description || fetchErr.message };
      }
    }

    const shippingAddress =
      orderDetails?.customer_details?.shipping_address ||
      orderDetails?.shipping_address ||
      null;

    return sendJson(res, 200, {
      verified: isValid,
      mode: 'razorpay_sdk_verify',
      message: isValid
        ? 'Razorpay SDK validatePaymentVerification() succeeded!'
        : 'Signature verification failed! Possible tampering or wrong Key Secret.',
      payload: {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      },
      shipping_address: shippingAddress,
      payment_details: paymentDetails,
      order_details: orderDetails,
      verified_at: new Date().toISOString(),
    });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Verification failed' });
  }
}

async function handleFetchPayment(req, res) {
  try {
    const body = await readJsonBody(req);
    const { paymentId } = body;
    const { keyId, keySecret } = resolveCredentials(body);

    if (!paymentId) {
      return sendJson(res, 400, { error: 'paymentId is required.' });
    }
    if (!keyId || !keySecret) {
      return sendJson(res, 400, { error: 'Both Key ID and Key Secret are required to fetch payment details via SDK.' });
    }

    const rzp = createSdkClient(keyId, keySecret);
    const payment = await rzp.payments.fetch(paymentId);
    return sendJson(res, 200, { ok: true, payment });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    return sendJson(res, statusCode, {
      ok: false,
      error: err.error?.description || err.message || 'Failed to fetch payment',
      raw: err.error || err,
    });
  }
}

async function handleRefundPayment(req, res) {
  try {
    const body = await readJsonBody(req);
    const { paymentId, amount, notes } = body;
    const { keyId, keySecret } = resolveCredentials(body);

    if (!paymentId) {
      return sendJson(res, 400, { error: 'paymentId is required to issue a refund.' });
    }

    const amountPaise = amount ? Math.round(Number(amount) * 100) : undefined;
    if (amount !== undefined && amount !== '' && (!Number.isFinite(amountPaise) || amountPaise < 100)) {
      return sendJson(res, 400, { error: 'Refund amount must be at least ₹1.00 (100 paise).' });
    }

    if (!keyId || !keySecret) {
      return sendJson(res, 400, { error: 'Both Key ID and Key Secret are required to issue a refund via Razorpay SDK.' });
    }

    const rzp = createSdkClient(keyId, keySecret);
    const refundPayload = {};
    if (amountPaise) refundPayload.amount = amountPaise;
    if (notes && typeof notes === 'object') refundPayload.notes = notes;

    const refund = await rzp.payments.refund(paymentId, refundPayload);
    return sendJson(res, 200, { ok: true, mode: 'razorpay_sdk', refund });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    return sendJson(res, statusCode, {
      ok: false,
      error: err.error?.description || err.message || 'Refund failed',
      raw: err.error || err,
    });
  }
}

async function handleCapturePayment(req, res) {
  try {
    const body = await readJsonBody(req);
    const { paymentId, amount, currency = 'INR' } = body;
    const { keyId, keySecret } = resolveCredentials(body);

    if (!paymentId) {
      return sendJson(res, 400, { error: 'paymentId is required to capture a payment.' });
    }

    const amountPaise = Math.round(Number(amount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return sendJson(res, 400, { error: 'Capture amount must be at least ₹1.00 (100 paise).' });
    }

    if (!keyId || !keySecret) {
      return sendJson(res, 400, { error: 'Both Key ID and Key Secret are required to capture a payment via Razorpay SDK.' });
    }

    const rzp = createSdkClient(keyId, keySecret);
    const payment = await rzp.payments.capture(paymentId, amountPaise, currency.toUpperCase());
    return sendJson(res, 200, { ok: true, mode: 'razorpay_sdk', payment });
  } catch (err) {
    const statusCode = err.statusCode || 500;
    return sendJson(res, statusCode, {
      ok: false,
      error: err.error?.description || err.message || 'Capture failed',
      raw: err.error || err,
    });
  }
}

async function handleShippingInfo(req, res) {
  try {
    const body = await readJsonBody(req);
    const addresses = Array.isArray(body.addresses) ? body.addresses : [];
    const codEnabled = process.env.MAGIC_COD_ENABLED !== 'false';
    const codFeePaise = Number(process.env.MAGIC_COD_FEE_PAISE || 4000);
    const shippingFeePaise = Number(process.env.MAGIC_SHIPPING_FEE_PAISE || 0);

    const mapped = addresses.map((addr, idx) => ({
      id: addr.id ?? String(idx),
      zipcode: addr.zipcode || '',
      state_code: addr.state_code || '',
      country: addr.country || 'IN',
      shipping_methods: [
        {
          id: 'standard',
          name: 'Standard Delivery',
          description: 'Delivery in 3-5 business days',
          serviceable: true,
          shipping_fee: shippingFeePaise,
          cod: codEnabled,
          cod_fee: codEnabled ? codFeePaise : 0,
        },
      ],
    }));

    return sendJson(res, 200, { addresses: mapped });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Shipping info error' });
  }
}

function handleConfig(req, res) {
  const envKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const envKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return sendJson(res, 200, {
    hasEnvKeyId: Boolean(envKeyId),
    hasEnvKeySecret: Boolean(envKeySecret),
    defaultKeyId: envKeyId || null,
    sdkPackage: 'razorpay',
  });
}

function handleHealth(req, res) {
  return sendJson(res, 200, { ok: true, service: 'razorpay-demo', sdk: 'razorpay' });
}

module.exports = {
  handleCreateOrder,
  handleVerifyPayment,
  handleFetchPayment,
  handleRefundPayment,
  handleCapturePayment,
  handleShippingInfo,
  handleConfig,
  handleHealth,
};
