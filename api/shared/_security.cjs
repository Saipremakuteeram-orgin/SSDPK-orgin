'use strict';

// Shared hardening helpers for the Vercel serverless functions.
// CommonJS (.cjs) so the api/*.js handlers can require() it directly.

const DEFAULT_ALLOWED_ORIGINS = [
  'https://sathyasaipremakuterram.org',
  'https://www.sathyasaipremakuterram.org'
];

function allowedOrigins() {
  const extra = String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
  const list = DEFAULT_ALLOWED_ORIGINS.concat(extra);
  // Local development and preview deployments.
  if (process.env.VERCEL_ENV !== 'production') {
    list.push('http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5500', 'http://127.0.0.1:5500');
  }
  return list;
}

function originAllowed(origin) {
  if (!origin) return true; // not a browser cross-origin request
  return allowedOrigins().indexOf(String(origin)) !== -1;
}

// Preview deployments and local runs serve the site from an ephemeral host, so
// treat the request's own origin as same-origin outside production.
function isSameDeploymentOrigin(req, origin) {
  if (process.env.VERCEL_ENV === 'production') return false;
  try {
    const parsed = new URL(String(origin));
    const headers = (req && req.headers) || {};
    const host = String(headers['x-forwarded-host'] || headers.host || '').toLowerCase();
    return !!host && parsed.host.toLowerCase() === host;
  } catch (e) {
    return false;
  }
}

function requestOriginAllowed(req, origin) {
  return originAllowed(origin) || isSameDeploymentOrigin(req, origin);
}

// Sets CORS headers only for allow-listed origins. Returns false when the
// caller's Origin is not allowed (the caller should then refuse the request).
function applyCors(req, res, methods, headers) {
  res.setHeader('Vary', 'Origin');
  const origin = req && req.headers ? String(req.headers.origin || '') : '';
  if (!origin) return true;
  if (!requestOriginAllowed(req, origin)) return false;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', methods || 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', headers || 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '600');
  return true;
}

// Blocks a state-changing request that a foreign browser page is making.
// Non-browser callers (server-to-server, curl, Razorpay) send no Origin and are
// still subject to their own auth/signature checks.
function enforceSameOrigin(req, res) {
  const origin = req && req.headers ? String(req.headers.origin || '') : '';
  if (requestOriginAllowed(req, origin)) return true;
  res.status(403).json({ error: 'Origin not allowed' });
  return false;
}

function secureApiHeaders(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
}

// Extracts the bearer token from an Authorization header, if present.
function bearerToken(req) {
  const header = req && req.headers ? String(req.headers.authorization || '') : '';
  if (!header || header.indexOf('Bearer ') !== 0) return '';
  return header.slice(7).trim();
}

function clientIp(req) {
  const fwd = req && req.headers ? req.headers['x-forwarded-for'] : '';
  const first = String(fwd || '').split(',')[0].trim();
  if (first) return first;
  return (req && req.socket && req.socket.remoteAddress) || 'unknown';
}

// Best-effort in-memory limiter. Serverless instances are ephemeral, so this
// raises the cost of abuse rather than providing a hard guarantee. Durable
// limiting belongs in a shared store (e.g. Upstash).
const buckets = new Map();
let lastSweep = 0;

function sweep(now) {
  if (now - lastSweep < 60000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (now - bucket.start > 10 * 60 * 1000) buckets.delete(key);
  }
}

function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.start >= windowMs) {
    buckets.set(key, { start: now, count: 1 });
    return { allowed: true, remaining: limit - 1 };
  }
  bucket.count += 1;
  return { allowed: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count) };
}

// Reads a request body while enforcing a byte cap (default 64KB).
function readBody(req, maxBytes) {
  const cap = typeof maxBytes === 'number' && maxBytes > 0 ? maxBytes : 64 * 1024;
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on('data', function (chunk) {
      size += chunk.length;
      if (size > cap) {
        const err = new Error('Request body too large');
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', function () { resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}

async function readJson(req, maxBytes) {
  const raw = await readBody(req, maxBytes);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    const err = new Error('Invalid JSON body');
    err.statusCode = 400;
    throw err;
  }
}

function sendBodyError(res, err) {
  const status = err && err.statusCode ? err.statusCode : 400;
  return res.status(status).json({ error: err && err.message ? err.message : 'Bad request' });
}

module.exports = {
  DEFAULT_ALLOWED_ORIGINS,
  allowedOrigins,
  originAllowed,
  requestOriginAllowed,
  applyCors,
  enforceSameOrigin,
  secureApiHeaders,
  bearerToken,
  clientIp,
  rateLimit,
  readBody,
  readJson,
  sendBodyError
};
