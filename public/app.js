const SESSION_CREDS_KEY = 'rzp_demo_session_creds';
const SESSION_HISTORY_KEY = 'rzp_demo_session_history';

const state = {
  checkoutType: 'standard', // 'standard' | 'magic'
  activeTab: 'payment',
  credentials: null, // { keyId, keySecret, useServerEnv }
  responses: {
    payment: null,
    order: null,
    verify: null,
    details: null,
    refund: null,
  },
  lastPayment: null,
  history: [],
};

const els = {
  modeBadge: document.getElementById('modeBadge'),
  setupCard: document.getElementById('setupCard'),
  setupForm: document.getElementById('setupForm'),
  useEnvKeysBtn: document.getElementById('useEnvKeysBtn'),
  sessionKeyBar: document.getElementById('sessionKeyBar'),
  activeKeyPreview: document.getElementById('activeKeyPreview'),
  activeSecretTag: document.getElementById('activeSecretTag'),
  changeKeysBtn: document.getElementById('changeKeysBtn'),
  workspaceSection: document.getElementById('workspaceSection'),
  btnCheckoutStandard: document.getElementById('btnCheckoutStandard'),
  btnCheckoutMagic: document.getElementById('btnCheckoutMagic'),
  magicSection: document.getElementById('magicSection'),
  magicItemName: document.getElementById('magicItemName'),
  magicItemSku: document.getElementById('magicItemSku'),
  magicItemQty: document.getElementById('magicItemQty'),
  magicCodFee: document.getElementById('magicCodFee'),
  magicEnableCod: document.getElementById('magicEnableCod'),
  magicShowCoupons: document.getElementById('magicShowCoupons'),
  magicSendAddress: document.getElementById('magicSendAddress'),
  magicAddressFields: document.getElementById('magicAddressFields'),
  shippingInfoUrl: document.getElementById('shippingInfoUrl'),
  shipLine1: document.getElementById('shipLine1'),
  shipCity: document.getElementById('shipCity'),
  shipState: document.getElementById('shipState'),
  shipZip: document.getElementById('shipZip'),
  keyId: document.getElementById('keyId'),
  keySecret: document.getElementById('keySecret'),
  amount: document.getElementById('amount'),
  paiseHint: document.getElementById('paiseHint'),
  customerName: document.getElementById('customerName'),
  customerPhone: document.getElementById('customerPhone'),
  customerEmail: document.getElementById('customerEmail'),
  receipt: document.getElementById('receipt'),
  merchantName: document.getElementById('merchantName'),
  description: document.getElementById('description'),
  themeColorPicker: document.getElementById('themeColorPicker'),
  themeColor: document.getElementById('themeColor'),
  methodFilter: document.getElementById('methodFilter'),
  logoUrl: document.getElementById('logoUrl'),
  notes: document.getElementById('notes'),
  lockContact: document.getElementById('lockContact'),
  payButton: document.getElementById('payButton'),
  paymentForm: document.getElementById('paymentForm'),
  statusBanner: document.getElementById('statusBanner'),
  statusTitle: document.getElementById('statusTitle'),
  statusSub: document.getElementById('statusSub'),
  resPaymentId: document.getElementById('resPaymentId'),
  resOrderId: document.getElementById('resOrderId'),
  resSignature: document.getElementById('resSignature'),
  resVerified: document.getElementById('resVerified'),
  postPaymentActions: document.getElementById('postPaymentActions'),
  refundAmountInput: document.getElementById('refundAmountInput'),
  refundBtn: document.getElementById('refundBtn'),
  captureBtn: document.getElementById('captureBtn'),
  jsonViewer: document.getElementById('jsonViewer'),
  copyJsonBtn: document.getElementById('copyJsonBtn'),
  clearResponseBtn: document.getElementById('clearResponseBtn'),
  historyBody: document.getElementById('historyBody'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),
};

function formatINR(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(num);
}

function updateAmountDisplay() {
  const val = Number(els.amount.value) || 0;
  els.paiseHint.textContent = `${Math.round(val * 100)} paise`;
  els.payButton.textContent = `Pay ${formatINR(val)} Now`;
}

function setCheckoutType(type) {
  state.checkoutType = type;
  const isMagic = type === 'magic';
  els.btnCheckoutStandard.classList.toggle('active', !isMagic);
  els.btnCheckoutMagic.classList.toggle('active', isMagic);
  els.magicSection.classList.toggle('hidden', !isMagic);
  els.modeBadge.textContent = isMagic ? 'Live Magic Checkout' : 'Live Razorpay SDK';
  renderActiveTab();
}

function setStatus(type, title, sub) {
  els.statusBanner.className = `status-banner status-${type}`;
  els.statusTitle.textContent = title;
  els.statusSub.textContent = sub;
}

function buildSdkSnippet() {
  const amountPaise = Math.round((Number(els.amount.value) || 499) * 100);
  const keyId = els.keyId.value.trim() || 'rzp_test_xxxxxxxxxxxxxx';
  const merchant = els.merchantName.value.trim() || 'My Store';
  const desc = els.description.value.trim() || 'Demo Payment';
  const theme = els.themeColor.value.trim() || '#2b84ea';

  return `// 1. Backend (Node.js - official 'razorpay' SDK)
const Razorpay = require('razorpay');
const { validatePaymentVerification } = require('razorpay/dist/utils/razorpay-utils');

const rzp = new Razorpay({
  key_id: '${keyId}',
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const order = await rzp.orders.create({
  amount: ${amountPaise},
  currency: 'INR',
  receipt: '${els.receipt.value.trim() || 'rcpt_demo_001'}',
});

// 2. Frontend (checkout.js)
const options = {
  key: '${keyId}',
  amount: order.amount,
  currency: 'INR',
  name: '${merchant}',
  description: '${desc}',
  order_id: order.id,
  theme: { color: '${theme}' },
  handler: (response) => console.log(response),
};
new Razorpay(options).open();`;
}

function renderActiveTab() {
  if (state.activeTab === 'snippet') {
    els.jsonViewer.textContent = buildSdkSnippet();
    els.copyJsonBtn.disabled = false;
    return;
  }
  const payload = state.responses[state.activeTab];
  if (!payload) {
    els.jsonViewer.textContent = JSON.stringify(
      {
        tab: state.activeTab,
        message: 'No data recorded for this tab yet.',
      },
      null,
      2
    );
    els.copyJsonBtn.disabled = true;
    return;
  }
  els.jsonViewer.textContent = JSON.stringify(payload, null, 2);
  els.copyJsonBtn.disabled = false;
}

function updateSummaryFields({ paymentId, orderId, signature, verified }) {
  els.resPaymentId.textContent = paymentId || '—';
  els.resOrderId.textContent = orderId || '—';
  els.resSignature.textContent = signature || '—';
  if (verified === true) {
    els.resVerified.textContent = 'Verified';
    els.resVerified.style.color = '#065f46';
  } else if (verified === false) {
    els.resVerified.textContent = 'Failed';
    els.resVerified.style.color = '#991b1b';
  } else if (verified === 'skipped') {
    els.resVerified.textContent = 'Skipped (no secret)';
    els.resVerified.style.color = '#92400e';
  } else {
    els.resVerified.textContent = '—';
    els.resVerified.style.color = '';
  }
}

function saveHistoryToSession() {
  try {
    sessionStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(state.history));
  } catch {
    // Ignore storage quota errors
  }
}

function addHistoryEntry(entry) {
  state.history.unshift(entry);
  saveHistoryToSession();
  renderHistory();
}

function renderHistory() {
  if (state.history.length === 0) {
    els.historyBody.innerHTML = `<tr class="empty-row"><td colspan="7">No transactions yet in this session.</td></tr>`;
    return;
  }

  els.historyBody.innerHTML = state.history
    .map((item, idx) => {
      const badgeClass =
        item.status === 'SUCCESS'
          ? 'badge-success'
          : item.status === 'FAILED'
          ? 'badge-failed'
          : 'badge-dismissed';
      return `
        <tr>
          <td>${item.time}</td>
          <td>${item.mode}</td>
          <td><span class="badge ${badgeClass}">${item.status}</span></td>
          <td>${formatINR(item.amount)}</td>
          <td><code>${item.paymentId || '—'}</code></td>
          <td><code>${item.orderId || '—'}</code></td>
          <td><button type="button" class="btn-ghost" data-history-idx="${idx}">Inspect</button></td>
        </tr>
      `;
    })
    .join('');
}

async function verifyOnServer(payload) {
  const res = await fetch('/api/verify-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function handlePaymentSuccess(rzpResponse, context) {
  setStatus(
    'success',
    'Payment Successful',
    `Payment ${rzpResponse.razorpay_payment_id} completed.`
  );

  state.responses.payment = rzpResponse;
  state.lastPayment = {
    paymentId: rzpResponse.razorpay_payment_id,
    amount: context.amount,
    keyId: context.keyId,
    keySecret: context.keySecret,
  };
  els.postPaymentActions.classList.remove('hidden');
  els.refundAmountInput.value = '';

  const verifyResult = await verifyOnServer({
    ...rzpResponse,
    keyId: context.keyId,
    keySecret: context.keySecret,
  });
  state.responses.verify = verifyResult;
  state.responses.details = verifyResult.payment_details || verifyResult.order_details
    ? {
        shipping_address: verifyResult.shipping_address || null,
        payment: verifyResult.payment_details || null,
        order: verifyResult.order_details || null,
      }
    : null;

  const verifiedState =
    verifyResult.verified === true
      ? true
      : verifyResult.verified === false
      ? false
      : 'skipped';

  updateSummaryFields({
    paymentId: rzpResponse.razorpay_payment_id,
    orderId: rzpResponse.razorpay_order_id || context.order?.id,
    signature: rzpResponse.razorpay_signature || '(none - client-only mode)',
    verified: verifiedState,
  });

  state.activeTab = 'payment';
  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === 'payment');
  });
  renderActiveTab();

  addHistoryEntry({
    time: new Date().toLocaleTimeString(),
    mode: state.checkoutType === 'magic' ? 'Magic' : 'Standard',
    status: 'SUCCESS',
    amount: context.amount,
    paymentId: rzpResponse.razorpay_payment_id,
    orderId: rzpResponse.razorpay_order_id || context.order?.id,
    responses: { ...state.responses },
  });
}

function handlePaymentFailure(errorResponse, context) {
  setStatus(
    'error',
    'Payment Failed',
    errorResponse?.error?.description || 'The payment could not be completed.'
  );

  state.responses.payment = errorResponse;
  state.responses.verify = null;

  updateSummaryFields({
    paymentId: errorResponse?.error?.metadata?.payment_id || '—',
    orderId: errorResponse?.error?.metadata?.order_id || context.order?.id || '—',
    signature: '—',
    verified: false,
  });

  state.activeTab = 'payment';
  document.querySelectorAll('.tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === 'payment');
  });
  renderActiveTab();

  addHistoryEntry({
    time: new Date().toLocaleTimeString(),
    mode: state.checkoutType === 'magic' ? 'Magic' : 'Standard',
    status: 'FAILED',
    amount: context.amount,
    paymentId: errorResponse?.error?.metadata?.payment_id,
    orderId: errorResponse?.error?.metadata?.order_id || context.order?.id,
    responses: { ...state.responses },
  });
}

function handlePaymentDismissed(context) {
  const dismissPayload = {
    status: 'dismissed',
    reason: 'User closed the checkout modal before completing payment.',
    order_id: context.order?.id || null,
    timestamp: new Date().toISOString(),
  };

  setStatus('warn', 'Checkout Dismissed', 'User closed the Razorpay modal without paying.');
  state.responses.payment = dismissPayload;
  state.responses.verify = null;

  updateSummaryFields({
    paymentId: '—',
    orderId: context.order?.id || '—',
    signature: '—',
    verified: null,
  });

  renderActiveTab();

  addHistoryEntry({
    time: new Date().toLocaleTimeString(),
    mode: state.checkoutType === 'magic' ? 'Magic' : 'Standard',
    status: 'DISMISSED',
    amount: context.amount,
    paymentId: null,
    orderId: context.order?.id,
    responses: { ...state.responses },
  });
}

async function initiatePayment(e) {
  e.preventDefault();

  const amount = Number(els.amount.value);
  if (!Number.isFinite(amount) || amount < 1) {
    alert('Please enter an amount of at least ₹1.00');
    return;
  }

  let parsedNotes = {};
  const rawNotes = els.notes.value.trim();
  if (rawNotes) {
    try {
      parsedNotes = JSON.parse(rawNotes);
    } catch {
      alert('Custom Notes must be valid JSON.');
      return;
    }
  }

  const keyId = state.credentials?.keyId || els.keyId.value.trim();
  const keySecret = state.credentials?.keySecret || els.keySecret.value.trim();

  if (!keyId) {
    alert('Please enter your Razorpay Test Key ID (rzp_test_...).');
    return;
  }

  els.payButton.disabled = true;
  els.payButton.textContent = 'Creating Order...';

  try {
    const isMagic = state.checkoutType === 'magic';
    const qty = Math.max(1, parseInt(els.magicItemQty?.value || '1', 10) || 1);
    const totalPaise = Math.round(amount * 100);
    const unitPaise = Math.round(totalPaise / qty);
    const magicLineItems = isMagic
      ? [
          {
            sku: els.magicItemSku?.value.trim() || 'DEMO-ITEM-01',
            variant_id: 'VAR-DEFAULT',
            name: els.magicItemName?.value.trim() || 'Demo Product',
            description: els.description.value.trim() || 'Standard Demo Item',
            offer_price: unitPaise,
            price: unitPaise,
            quantity: qty,
            type: 'physical',
          },
        ]
      : undefined;

    const rawPhoneInput = els.customerPhone.value.trim().replace(/\s+/g, '');
    const normalizedPhone = /^\d{10}$/.test(rawPhoneInput) ? `+91${rawPhoneInput}` : rawPhoneInput;
    const customerDetails =
      isMagic && els.magicSendAddress?.checked
        ? {
            name: els.customerName.value.trim(),
            email: els.customerEmail.value.trim(),
            contact: normalizedPhone,
            shipping_address: {
              name: els.customerName.value.trim(),
              contact: normalizedPhone,
              line1: els.shipLine1?.value.trim() || 'MG Road, 2nd Cross',
              city: els.shipCity?.value.trim() || 'Bengaluru',
              state: els.shipState?.value.trim() || 'Karnataka',
              country: 'IN',
              zipcode: els.shipZip?.value.trim() || '560038',
            },
          }
        : undefined;

    const codFee =
      isMagic && els.magicEnableCod?.checked
        ? Number(els.magicCodFee?.value || 0)
        : undefined;

    const orderRes = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt: els.receipt.value.trim() || undefined,
        notes: parsedNotes,
        magicCheckout: isMagic,
        lineItems: magicLineItems,
        codFee,
        customerDetails,
        keyId,
        keySecret,
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      setStatus('error', 'Order Creation Failed', orderData.error || 'Could not create order.');
      state.responses.order = orderData;
      state.responses.payment = orderData;
      renderActiveTab();
      return;
    }

    state.responses.order = orderData.order;
    state.responses.payment = null;
    state.responses.verify = null;
    state.responses.details = null;
    state.responses.refund = null;
    state.lastPayment = null;
    els.postPaymentActions.classList.add('hidden');

    const context = {
      amount,
      keyId,
      keySecret,
      order: orderData.order,
      customerName: els.customerName.value.trim(),
      customerPhone: els.customerPhone.value.trim(),
      customerEmail: els.customerEmail.value.trim(),
      merchantName: els.merchantName.value.trim() || 'My Store',
      description: els.description.value.trim(),
      notes: parsedNotes,
    };

    if (typeof window.Razorpay === 'undefined') {
      setStatus(
        'error',
        'Razorpay Checkout Script Not Loaded',
        'Could not load https://checkout.razorpay.com/v1/checkout.js. Check internet access.'
      );
      return;
    }

    const themeColor = els.themeColor.value.trim() || '#2b84ea';
    const logoUrl = els.logoUrl.value.trim();
    const methodFilter = els.methodFilter.value;

    const rawPhone = context.customerPhone.replace(/\s+/g, '');
    const formattedPhone = /^\d{10}$/.test(rawPhone) ? `+91${rawPhone}` : rawPhone;

    const options = {
      key: keyId,
      amount: orderData.order.amount,
      currency: 'INR',
      name: context.merchantName,
      description: context.description || 'Demo Payment',
      prefill: {
        name: context.customerName,
        email: context.customerEmail,
        contact: formattedPhone,
      },
      notes: context.notes,
      theme: { color: themeColor },
      handler: (response) => handlePaymentSuccess(response, context),
      modal: {
        ondismiss: () => handlePaymentDismissed(context),
      },
    };

    if (els.lockContact?.checked) {
      options.readonly = { contact: true, email: true, name: true };
    }

    if (isMagic) {
      options.one_click_checkout = true;
      options.show_coupons = Boolean(els.magicShowCoupons?.checked);
    }

    if (logoUrl) {
      options.image = logoUrl;
    }

    if (methodFilter !== 'all') {
      options.config = {
        display: {
          blocks: {
            filtered: {
              name: `Pay via ${methodFilter.toUpperCase()}`,
              instruments: [{ method: methodFilter }],
            },
          },
          sequence: ['block.filtered'],
          preferences: { show_default_blocks: false },
        },
      };
    }

    // Only attach order_id if created via Razorpay SDK
    if (orderData.mode === 'razorpay_sdk' && orderData.order?.id) {
      options.order_id = orderData.order.id;
    }

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => handlePaymentFailure(resp, context));
    rzp.open();
  } catch (err) {
    setStatus('error', 'Request Error', err.message || 'Unexpected error initiating payment.');
  } finally {
    els.payButton.disabled = false;
    updateAmountDisplay();
  }
}

// Event Listeners
els.btnCheckoutStandard.addEventListener('click', () => setCheckoutType('standard'));
els.btnCheckoutMagic.addEventListener('click', () => setCheckoutType('magic'));
els.magicSendAddress?.addEventListener('change', () => {
  els.magicAddressFields?.classList.toggle('hidden', !els.magicSendAddress.checked);
});
els.amount.addEventListener('input', updateAmountDisplay);

document.querySelectorAll('.preset').forEach((btn) => {
  btn.addEventListener('click', () => {
    els.amount.value = btn.dataset.amount;
    updateAmountDisplay();
  });
});

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    state.activeTab = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
    renderActiveTab();
  });
});

els.copyJsonBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(els.jsonViewer.textContent);
    const orig = els.copyJsonBtn.textContent;
    els.copyJsonBtn.textContent = 'Copied!';
    setTimeout(() => {
      els.copyJsonBtn.textContent = orig;
    }, 1200);
  } catch {
    alert('Could not copy to clipboard.');
  }
});

els.clearResponseBtn.addEventListener('click', () => {
  state.responses = { payment: null, order: null, verify: null, details: null, refund: null };
  state.lastPayment = null;
  els.postPaymentActions.classList.add('hidden');
  setStatus('idle', 'Waiting for Payment', 'Fill the form on the left and click Pay Now to see the response.');
  updateSummaryFields({ paymentId: null, orderId: null, signature: null, verified: null });
  renderActiveTab();
});

els.themeColorPicker.addEventListener('input', () => {
  els.themeColor.value = els.themeColorPicker.value;
});

els.themeColor.addEventListener('input', () => {
  if (/^#[0-9a-fA-F]{6}$/.test(els.themeColor.value.trim())) {
    els.themeColorPicker.value = els.themeColor.value.trim();
  }
});

document.querySelectorAll('.color-preset').forEach((btn) => {
  btn.addEventListener('click', () => {
    const color = btn.dataset.color;
    els.themeColor.value = color;
    els.themeColorPicker.value = color;
  });
});

document.querySelectorAll('[data-copy-target]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const el = document.getElementById(btn.dataset.copyTarget);
    const val = el?.textContent?.trim();
    if (!val || val === '—') return;
    try {
      await navigator.clipboard.writeText(val);
      const orig = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(() => {
        btn.textContent = orig;
      }, 1000);
    } catch {
      alert('Copy failed.');
    }
  });
});

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
  renderActiveTab();
}

els.refundBtn.addEventListener('click', async () => {
  if (!state.lastPayment) return;
  const refundAmt = els.refundAmountInput.value.trim();
  els.refundBtn.disabled = true;
  els.refundBtn.textContent = 'Refunding...';
  try {
    const res = await fetch('/api/refund-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentId: state.lastPayment.paymentId,
        amount: refundAmt ? Number(refundAmt) : undefined,
        keyId: state.lastPayment.keyId,
        keySecret: state.lastPayment.keySecret,
      }),
    });
    const data = await res.json();
    state.responses.refund = data;
    switchTab('refund');
    if (res.ok) {
      setStatus('warn', 'Refund Issued', `Refund ${data.refund?.id || ''} processed for ${state.lastPayment.paymentId}.`);
    } else {
      setStatus('error', 'Refund Failed', data.error || 'Could not process refund.');
    }
  } catch (err) {
    setStatus('error', 'Refund Error', err.message);
  } finally {
    els.refundBtn.disabled = false;
    els.refundBtn.textContent = 'Issue Refund';
  }
});

els.captureBtn.addEventListener('click', async () => {
  if (!state.lastPayment) return;
  els.captureBtn.disabled = true;
  els.captureBtn.textContent = 'Capturing...';
  try {
    const res = await fetch('/api/capture-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentId: state.lastPayment.paymentId,
        amount: state.lastPayment.amount,
        keyId: state.lastPayment.keyId,
        keySecret: state.lastPayment.keySecret,
      }),
    });
    const data = await res.json();
    state.responses.refund = data;
    switchTab('refund');
    if (res.ok) {
      setStatus('success', 'Payment Captured', `Payment ${state.lastPayment.paymentId} captured.`);
    } else {
      setStatus('error', 'Capture Failed', data.error || 'Could not capture payment.');
    }
  } catch (err) {
    setStatus('error', 'Capture Error', err.message);
  } finally {
    els.captureBtn.disabled = false;
    els.captureBtn.textContent = 'Capture';
  }
});

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

els.exportJsonBtn.addEventListener('click', () => {
  if (state.history.length === 0) return alert('No transactions to export.');
  downloadFile(
    `razorpay-demo-log-${Date.now()}.json`,
    JSON.stringify(state.history, null, 2),
    'application/json'
  );
});

els.exportCsvBtn.addEventListener('click', () => {
  if (state.history.length === 0) return alert('No transactions to export.');
  const headers = ['Time', 'Mode', 'Status', 'Amount', 'Payment ID', 'Order ID'];
  const rows = state.history.map((h) => [
    h.time,
    h.mode,
    h.status,
    h.amount,
    h.paymentId || '',
    h.orderId || '',
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  downloadFile(`razorpay-demo-log-${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
});

els.clearHistoryBtn.addEventListener('click', () => {
  state.history = [];
  saveHistoryToSession();
  renderHistory();
});

els.historyBody.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-history-idx]');
  if (!btn) return;
  const item = state.history[Number(btn.dataset.historyIdx)];
  if (!item) return;
  state.responses = { ...item.responses };
  updateSummaryFields({
    paymentId: item.paymentId,
    orderId: item.orderId,
    signature: item.responses.payment?.razorpay_signature,
    verified: item.responses.verify?.verified,
  });
  renderActiveTab();
});

function applyCredentials(creds) {
  state.credentials = creds;
  try {
    sessionStorage.setItem(SESSION_CREDS_KEY, JSON.stringify(creds));
  } catch {
    // Ignore storage errors
  }
  els.setupCard.classList.add('hidden');
  els.sessionKeyBar.classList.remove('hidden');
  els.workspaceSection.classList.remove('hidden');
  els.activeKeyPreview.textContent = creds.keyId;
  if (creds.useServerEnv) {
    els.activeSecretTag.textContent = 'Server .env secret';
  } else {
    els.activeSecretTag.textContent = creds.keySecret ? 'Secret in session' : 'Client-only (no secret)';
  }
}

function openSetupGate() {
  if (state.credentials?.keyId) {
    els.keyId.value = state.credentials.keyId;
    els.keySecret.value = state.credentials.keySecret || '';
  }
  els.setupCard.classList.remove('hidden');
  els.sessionKeyBar.classList.add('hidden');
  els.workspaceSection.classList.add('hidden');
}

els.setupForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const keyId = els.keyId.value.trim();
  const keySecret = els.keySecret.value.trim();
  if (!keyId) {
    alert('Please enter your Razorpay Test Key ID (rzp_test_...).');
    return;
  }
  applyCredentials({ keyId, keySecret, useServerEnv: false });
});

els.changeKeysBtn.addEventListener('click', () => {
  state.credentials = null;
  sessionStorage.removeItem(SESSION_CREDS_KEY);
  openSetupGate();
});

function initSession() {
  if (els.shippingInfoUrl) {
    els.shippingInfoUrl.textContent = `${window.location.origin}/api/shipping-info`;
  }
  try {
    const savedHistory = sessionStorage.getItem(SESSION_HISTORY_KEY);
    if (savedHistory) {
      const parsed = JSON.parse(savedHistory);
      if (Array.isArray(parsed)) state.history = parsed;
    }
    const savedCreds = sessionStorage.getItem(SESSION_CREDS_KEY);
    if (savedCreds) {
      const parsedCreds = JSON.parse(savedCreds);
      if (parsedCreds?.keyId) {
        applyCredentials(parsedCreds);
      }
    }
  } catch {
    // Ignore invalid sessionStorage data
  }

  fetch('/api/config')
    .then((r) => r.json())
    .then((cfg) => {
      if (cfg.hasEnvKeyId && cfg.defaultKeyId) {
        els.useEnvKeysBtn.classList.remove('hidden');
        els.useEnvKeysBtn.addEventListener('click', () => {
          applyCredentials({
            keyId: cfg.defaultKeyId,
            keySecret: '',
            useServerEnv: Boolean(cfg.hasEnvKeySecret),
          });
        });
      }
    })
    .catch(() => {});
}

els.paymentForm.addEventListener('submit', initiatePayment);

initSession();
updateAmountDisplay();
renderActiveTab();
renderHistory();
