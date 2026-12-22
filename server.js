const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env from project directory if present
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const {
  handleCreateOrder,
  handleVerifyPayment,
  handleFetchPayment,
  handleRefundPayment,
  handleCapturePayment,
  handleShippingInfo,
  handleConfig,
  handleHealth,
} = require('./lib/razorpay-handlers');

const PORT = process.env.PORT || 3456;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function serveStatic(req, res) {
  const reqPath = (req.url || '/').split('?')[0];
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const fullPath = path.normalize(path.join(PUBLIC_DIR, safePath));

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500);
      return res.end(err.code === 'ENOENT' ? 'Not Found' : 'Server Error');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/create-order') {
    return handleCreateOrder(req, res);
  }
  if (req.method === 'POST' && req.url === '/api/verify-payment') {
    return handleVerifyPayment(req, res);
  }
  if (req.method === 'POST' && req.url === '/api/fetch-payment') {
    return handleFetchPayment(req, res);
  }
  if (req.method === 'POST' && req.url === '/api/refund-payment') {
    return handleRefundPayment(req, res);
  }
  if (req.method === 'POST' && req.url === '/api/capture-payment') {
    return handleCapturePayment(req, res);
  }
  if ((req.method === 'POST' || req.method === 'GET') && req.url === '/api/shipping-info') {
    return handleShippingInfo(req, res);
  }
  if (req.method === 'GET' && req.url === '/api/config') {
    return handleConfig(req, res);
  }
  if (req.method === 'GET' && req.url === '/api/health') {
    return handleHealth(req, res);
  }
  return serveStatic(req, res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Razorpay SDK Demo running at http://127.0.0.1:${PORT}`);
});
