// api/_mail.js
// Shared Resend caller for Vercel serverless functions (notify-event, send-welcome).
// Uses Resend's batch endpoint: https://resend.com/docs/api-reference/emails/send-batch-emails

const { applyCors, readBody: readLimitedBody } = require('./shared/_security.cjs');

const RESEND_BATCH_URL = 'https://api.resend.com/batch';
const RESEND_EMAIL_URL = 'https://api.resend.com/emails';
const MAX_EMAILS_PER_REQUEST = 2000;

// Only allow-listed browser origins may call these endpoints cross-origin.
function cors(req, res) {
  return applyCors(req, res, 'GET, POST, OPTIONS', 'Content-Type, Authorization');
}

// Size-capped JSON body reader (default 64KB).
async function readBody(req) {
  const raw = await readLimitedBody(req, 64 * 1024);
  try {
    return JSON.parse(raw || '{}');
  } catch (e) {
    const err = new Error('Invalid JSON body');
    err.statusCode = 400;
    throw err;
  }
}

function getApiKey() {
  return process.env.RESEND_API_KEY;
}

function fromAddress() {
  const name = process.env.RESEND_FROM_NAME || 'Sathya Sai Prema Kuteeram';
  const email = process.env.RESEND_FROM_EMAIL || '';
  return email ? name + ' <' + email + '>' : name;
}

function fromEmail() {
  return process.env.RESEND_FROM_EMAIL || '';
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Sends an array of { to, subject, text, html } messages via Resend batch.
// Returns { ok, sent, failed, results }.
async function sendBatch(messages) {
  if (!getApiKey()) {
    return { ok: false, sent: 0, failed: messages.length, error: 'RESEND_API_KEY not configured on server' };
  }

  const from = fromAddress();
  const normalized = (messages || [])
    .map(function (m) { return {
      from: from,
      to: m.to,
      subject: m.subject,
      text: m.text,
      html: m.html
    }; })
    .filter(function (m) { return isValidEmail(m.to); });

  let sent = 0;
  let failed = 0;
  const results = [];

  for (let i = 0; i < normalized.length; i += 100) {
    const chunk = normalized.slice(i, i + 100);
    try {
      const res = await fetch(RESEND_BATCH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + getApiKey()
        },
        body: JSON.stringify(chunk)
      });
      if (res.ok) {
        sent += chunk.length;
        results.push({ chunk: i / 100, ok: true });
      } else {
        failed += chunk.length;
        results.push({ chunk: i / 100, ok: false, status: res.status });
      }
    } catch (e) {
      failed += chunk.length;
      results.push({ chunk: i / 100, ok: false, error: e.message });
    }
  }

  return { ok: failed === 0, sent: sent, failed: failed, results: results };
}

async function sendSingle(message) {
  if (!getApiKey()) {
    return { ok: false, error: 'RESEND_API_KEY not configured on server' };
  }
  const to = message && message.to;
  if (!isValidEmail(to)) {
    return { ok: false, error: 'Invalid recipient email' };
  }
  const payload = {
    from: fromAddress(),
    to: to,
    subject: message.subject,
    text: message.text,
    html: message.html
  };
  if (Array.isArray(message.attachments) && message.attachments.length > 0) {
    payload.attachments = message.attachments.map(function (a) {
      return { filename: a.filename, content: a.content };
    });
  }
  try {
    const res = await fetch(RESEND_EMAIL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + getApiKey()
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.message || data.error || 'Resend send failed' };
    }
    return { ok: true, id: data.id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { cors, readBody, getApiKey, fromAddress, fromEmail, isValidEmail, sendBatch, sendSingle, MAX_EMAILS_PER_REQUEST };