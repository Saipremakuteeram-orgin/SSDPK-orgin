// api/send-welcome.js
// Sends a welcome email to a newly registered member.
// Called from signup/login/dashboard: POST /api/send-welcome { email, name }
//
// SECURITY: this used to be an open relay (anyone could send trust-branded mail
// to any address). It now requires the caller's Supabase access token and only
// mails the address that token belongs to.

const { createClient } = require('@supabase/supabase-js');
const { buildWelcomeEmail } = require('../js/mail-helpers.js');
const { sendBatch, isValidEmail, fromEmail } = require('./_mail.js');
const { applyCors, enforceSameOrigin, secureApiHeaders, clientIp, rateLimit, readJson } = require('./shared/_security.cjs');
const { verifiedUser } = require('./shared/_auth.cjs');

// ── Mirror a website signup to the Trust CRM as a contact (upsert by email).
// Best-effort — never blocks the welcome email. Reads CRM_WEBHOOK_URL /
// CRM_WEBHOOK_SECRET from the server environment (Vercel). The website signup
// is explicit consent, so we pass consent:true. ──
async function pushContactToCrm(contact) {
  const url = process.env.CRM_WEBHOOK_URL;
  const secret = process.env.CRM_WEBHOOK_SECRET;
  if (!url || !secret) return;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const base = url.replace(/\/$/, '');
    await fetch(base + '/api/webhooks/website-contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Trust-Webhook-Key': secret },
      body: JSON.stringify({ contact: Object.assign({ consent: true }, contact) }),
      signal: ctrl.signal,
    });
    clearTimeout(t);
  } catch (err) {
    console.error('[send-welcome] CRM contact push failed (non-fatal):', err.message);
  }
}

module.exports = async function handler(req, res) {
  if (!applyCors(req, res, 'POST, OPTIONS', 'Content-Type, Authorization')) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  secureApiHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;

  if (!rateLimit('welcome:' + clientIp(req), 5, 60 * 1000).allowed) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Too many requests' });
  }

  let body;
  try {
    body = await readJson(req, 8 * 1024);
  } catch (e) {
    return res.status(e.statusCode || 400).json({ error: e.message || 'Invalid request body' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const sb = createClient(supabaseUrl, serviceKey);
  const user = await verifiedUser(sb, req);
  if (!user) {
    return res.status(401).json({ error: 'Sign in to receive the welcome email' });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email && email !== user.email) {
    return res.status(403).json({ error: 'Email does not match the signed-in account' });
  }
  if (!isValidEmail(user.email)) {
    return res.status(400).json({ error: 'A valid email is required' });
  }

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  const welcome = buildWelcomeEmail(name, fromEmail());

  const result = await sendBatch([Object.assign({ to: user.email }, welcome)]);
  if (!result.ok && result.error) {
    return res.status(500).json({ error: result.error });
  }

  // Fire-and-forget: save this member as a CRM contact.
  pushContactToCrm({ name, email: user.email, phone: body.phone || '' }).catch(() => {});

  return res.status(200).json({ sent: result.sent, failed: result.failed });
};
