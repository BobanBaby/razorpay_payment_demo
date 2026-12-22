const { handleCapturePayment } = require('../lib/razorpay-handlers');

module.exports = (req, res) => {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Method Not Allowed' }));
  }
  return handleCapturePayment(req, res);
};
