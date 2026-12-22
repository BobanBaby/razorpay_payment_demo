const { handleHealth } = require('../lib/razorpay-handlers');

module.exports = (req, res) => handleHealth(req, res);
