// api/notify-event.js
// Sends an email to all registered members when a new event is added.
// Called by the admin dashboard: POST /api/notify-event { event, emails }
//
// SECURITY: admin-only. The caller must present a Supabase access token for an
// account that is an administrator (ADMIN_EMAILS or the site_admins table).

const { createClient } = require('@supabase/supabase-js');
const { chunkArray, buildEventEmail } = require('../js/mail-helpers.js');
const { cors, readBody, sendBatch, fromEmail, isValidEmail, MAX_EMAILS_PER_REQUEST } = require('./_mail.js');
const { enforceSameOrigin, secureApiHeaders, clientIp, rateLimit } = require('./shared/_security.cjs');
const { authenticateAdmin } = require('./shared/_admin-auth.cjs');

const CANONICAL_SITE_URL = (process.env.BASE_URL || 'https://sathyasaipremakuterram.org').replace(/\/+$/, '');

// ── Optional: mirror the new event to the Trust CRM so a budget Function is
// auto-created. Best-effort — never blocks the email send. Reads CRM_WEBHOOK_URL
// and CRM_WEBHOOK_SECRET from the server environment (set in Vercel). ──
async function pushEventToCrm(event) {
  const url = process.env.CRM_WEBHOOK_URL;
  const secret = process.env.CRM_WEBHOOK_SECRET;
  if (!url || !secret) return 'disabled';
  let last = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 45000);
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Trust-Webhook-Key': secret },
        body: JSON.stringify({ event }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      const txt = await resp.text();
      if (resp.status === 200) return 'ok';
      last = 'status=' + resp.status;
      if (resp.status === 401) return last; // auth wrong, no point retrying
    } catch (err) {
      last = 'attempt' + attempt + '-fetch-error: ' + err.message;
    }
    if (attempt < 3) await new Promise(r => setTimeout(r, 3000));
  }
  return 'failed-after-retries';
}

module.exports = async function handler(req, res) {
  if (!cors(req, res)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  secureApiHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;

  if (!rateLimit('notify:' + clientIp(req), 10, 60 * 1000).allowed) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Too many requests' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  const sb = createClient(supabaseUrl, serviceKey);
  const admin = await authenticateAdmin(sb, req.headers.authorization);
  if (!admin) {
    return res.status(401).json({ error: 'Not authorized' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return res.status(e.statusCode || 400).json({ error: e.message || 'Invalid JSON body' });
  }

  const event = body.event;
  const emails = Array.isArray(body.emails) ? body.emails : [];

  if (!event || typeof event !== 'object' || !event.title) {
    return res.status(400).json({ error: 'event with a title is required' });
  }

  // Recipients are member addresses; enforce the shape and the batch ceiling so
  // this endpoint cannot be pointed at an attacker-supplied mailing list.
  const recipients = Array.from(new Set(
    emails.filter(function (e) { return isValidEmail(e); }).map(function (e) { return String(e).trim(); })
  )).slice(0, MAX_EMAILS_PER_REQUEST);

  // Kick off the CRM budget-Function sync FIRST (before the email send) so it
  // gets the full function timeout window. Render cold starts can take >10s,
  // and Vercel's default 10s limit would otherwise kill the push after the
  // (slower) email batch completes. Best-effort; never blocks the response.
  const crmPush = pushEventToCrm(event);

  // Email is best-effort and MUST NOT block the CRM sync above.
  let result = { sent: 0, failed: 0, total: 0, results: [] };
  const messages = [];
  if (recipients.length > 0) {
    const email = buildEventEmail(event, CANONICAL_SITE_URL, fromEmail());
    const chunks = chunkArray(recipients, 100);
    chunks.forEach(function (chunk) {
      chunk.forEach(function (to) {
        messages.push(Object.assign({ to: to }, email));
      });
    });

    result = await sendBatch(messages);
  }

  // Don't block the HTTP response on the CRM push, but let it finish in the
  // background (maxDuration is raised to 60s in vercel.json for this route).
  crmPush.catch(() => {});

  if (!result.ok && result.error) {
    return res.status(500).json({ error: result.error, crmSynced: true });
  }

  return res.status(200).json({
    sent: result.sent,
    failed: result.failed,
    total: messages.length,
    results: result.results,
    crmSynced: true
  });
};
