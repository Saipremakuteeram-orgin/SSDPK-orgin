// api/razorpay.js — single dispatcher for all razorpay actions to stay within Vercel Hobby 12-function limit
// Replaces 8 separate files: order, payment-link, subscription, config, history, subscribe, plans, webhook
// Verifiable via vercel.json rewrites: /api/razorpay/:action* -> /api/razorpay?action=:action

const { createClient } = require('@supabase/supabase-js');
const { validateAmount, buildOrderPayload, buildPaymentLinkPayload, buildSubscriptionPayload, verifySignature, mapWebhookToDonation } = require('./razorpay/_helpers.cjs');
const { razorpayHeaders } = require('./razorpay/_lib.js');
const sendTelegramAlert = require('./razorpay/_telegram.js');
const { isAdminEmail, checkSiteAdmin } = require('./shared/_admin-auth.cjs');
const {
  applyCors,
  enforceSameOrigin,
  secureApiHeaders,
  bearerToken,
  clientIp,
  rateLimit,
  readBody,
  readJson
} = require('./shared/_security.cjs');

const PURPOSES = [
  { id: 'annadana', amount: 101, labelKey: 'seva.purposeAnnadana' },
  { id: 'homam', amount: 1101, labelKey: 'seva.purposeHomam' },
  { id: 'veda', amount: 501, labelKey: 'seva.purposeVeda' },
  { id: 'grocery', amount: 251, labelKey: 'seva.purposeGrocery' }
];

// Money-moving endpoints create real Razorpay resources, so they are throttled
// per client IP. Serverless instances are ephemeral; this is a cost barrier.
const CREATE_LIMIT_PER_MINUTE = 10;

module.exports = async function handler(req, res) {
  if (!applyCors(req, res, 'GET, POST, OPTIONS', 'Content-Type, Authorization, X-Razorpay-Signature')) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  secureApiHeaders(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = new URL(req.url || '/', 'http://x');
  let action = url.searchParams.get('action') || '';
  if (!action) {
    const last = (url.pathname || '').split('/').pop().split('?')[0];
    action = last || '';
  }
  // Normalize dashes and aliases
  action = String(action).toLowerCase().replace(/_/g, '-');
  // Map aliases
  if (action === 'payment_link' || action === 'paymentlink') action = 'payment-link';
  if (action === 'razorpay' || action === '') action = 'order'; // fallback

  try {
    switch (action) {
      case 'order': return await handleOrder(req, res);
      case 'payment-link': return await handlePaymentLink(req, res);
      case 'subscription': return await handleSubscription(req, res);
      case 'config': return await handleConfig(req, res);
      case 'history': return await handleHistory(req, res);
      case 'subscribe': return await handleSubscribe(req, res);
      case 'plans': return await handlePlans(req, res);
      case 'stats': return await handleStats(req, res);
      case 'webhook': return await handleWebhook(req, res);
      default: return res.status(404).json({ error: 'Unknown razorpay action' });
    }
  } catch (e) {
    const status = e && e.statusCode ? e.statusCode : 500;
    if (status >= 500) console.error('[razorpay]', action, e && e.message);
    return res.status(status).json({
      error: status === 413 ? 'Request body too large' : status === 400 ? 'Invalid JSON body' : 'Server error'
    });
  }
};

function jsonBody(req, maxBytes) {
  return readJson(req, maxBytes || 16 * 1024);
}

function tooMany(res) {
  res.setHeader('Retry-After', '60');
  return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
}

function supabaseOrFail(res) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    res.status(500).json({ error: 'Server not configured' });
    return null;
  }
  return createClient(supabaseUrl, serviceKey);
}

// Verifies a Supabase access token and returns the authenticated user's email.
async function verifiedEmail(sb, req) {
  const token = bearerToken(req);
  if (!token) return null;
  try {
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data || !data.user || !data.user.email) return null;
    return data.user.email.trim().toLowerCase();
  } catch (e) {
    return null;
  }
}

async function isAdminEmailVerified(sb, email) {
  if (!email) return false;
  if (isAdminEmail(email)) return true;
  return checkSiteAdmin(sb, email);
}

async function handleOrder(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;
  if (!rateLimit('order:' + clientIp(req), CREATE_LIMIT_PER_MINUTE, 60 * 1000).allowed) return tooMany(res);
  const body = await jsonBody(req);
  const { amount, purpose, donor, trust } = body;
  const rupees = validateAmount(amount);
  if (rupees === null) return res.status(400).json({ error: 'Invalid amount' });
  if (trust !== 'A' && trust !== 'B') return res.status(400).json({ error: 'Invalid trust' });
  const payload = buildOrderPayload(rupees, purpose, donor, trust);
  payload.amount = rupees * 100;
  try {
    const rp = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: razorpayHeaders(), body: JSON.stringify(payload) });
    const data = await rp.json();
    if (!rp.ok) return res.status(502).json({ error: data.error && data.error.description || 'Razorpay order failed' });
    return res.status(200).json({ order_id: data.id, key_id: process.env.RAZORPAY_KEY_ID, amount: rupees, currency: 'INR' });
  } catch (e) { return res.status(500).json({ error: 'Razorpay order failed' }); }
}

async function handlePaymentLink(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;
  if (!rateLimit('payment-link:' + clientIp(req), CREATE_LIMIT_PER_MINUTE, 60 * 1000).allowed) return tooMany(res);
  const body = await jsonBody(req);
  const { amount, purpose, donor, trust } = body;
  const rupees = validateAmount(amount);
  if (rupees === null) return res.status(400).json({ error: 'Invalid amount' });
  if (trust !== 'A' && trust !== 'B') return res.status(400).json({ error: 'Invalid trust' });
  const payload = buildPaymentLinkPayload(rupees, purpose, donor, trust);
  try {
    const rp = await fetch('https://api.razorpay.com/v1/payment_links', { method: 'POST', headers: razorpayHeaders(), body: JSON.stringify(payload) });
    const data = await rp.json();
    if (!rp.ok) return res.status(502).json({ error: data.error && data.error.description || 'Razorpay link failed' });
    return res.status(200).json({ short_url: data.short_url, id: data.id });
  } catch (e) { return res.status(500).json({ error: 'Razorpay link failed' }); }
}

async function handleSubscription(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;
  if (!rateLimit('subscription:' + clientIp(req), CREATE_LIMIT_PER_MINUTE, 60 * 1000).allowed) return tooMany(res);
  const body = await jsonBody(req);
  const { amount, interval, donor, trust } = body;
  const rupees = validateAmount(amount);
  if (rupees === null) return res.status(400).json({ error: 'Invalid amount' });
  if (trust !== 'A' && trust !== 'B') return res.status(400).json({ error: 'Invalid trust' });
  const payload = buildSubscriptionPayload(rupees, interval, donor, trust);
  try {
    const rp = await fetch('https://api.razorpay.com/v1/subscriptions', { method: 'POST', headers: razorpayHeaders(), body: JSON.stringify(payload) });
    const data = await rp.json();
    if (!rp.ok) return res.status(502).json({ error: data.error && data.error.description || 'Razorpay subscription failed' });
    return res.status(200).json({ subscription_id: data.id, key_id: process.env.RAZORPAY_KEY_ID, amount: rupees });
  } catch (e) { return res.status(500).json({ error: 'Razorpay subscription failed' }); }
}

async function handleConfig(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;
  const paymentLinkId = process.env.RAZORPAY_PAYMENT_LINK_ID || '';
  const subscriptionId = process.env.RAZORPAY_SUBSCRIPTION_ID || '';
  let paymentLinkShortUrl = null;
  if (paymentLinkId) {
    try {
      const rp = await fetch('https://api.razorpay.com/v1/payment_links/' + encodeURIComponent(paymentLinkId), { headers: razorpayHeaders() });
      const data = await rp.json();
      if (rp.ok && data.short_url) paymentLinkShortUrl = data.short_url;
    } catch (e) {}
  }
  return res.status(200).json({ key_id: process.env.RAZORPAY_KEY_ID || '', payment_link_id: paymentLinkId || null, payment_link_short_url: paymentLinkShortUrl, subscription_id: subscriptionId || null });
}

// Only the authenticated donor (or an admin) may read a contribution history.
async function handleHistory(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;
  if (!rateLimit('history:' + clientIp(req), 30, 60 * 1000).allowed) return tooMany(res);

  const sb = supabaseOrFail(res);
  if (!sb) return;

  const actorEmail = await verifiedEmail(sb, req);
  if (!actorEmail) return res.status(401).json({ error: 'Sign in to view your contribution history' });

  const body = await jsonBody(req);
  const requested = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const admin = await isAdminEmailVerified(sb, actorEmail);

  if (requested && requested !== actorEmail && !admin) {
    return res.status(403).json({ error: 'You can only view your own contribution history' });
  }
  const email = requested || actorEmail;
  if (!email.includes('@')) return res.status(400).json({ error: 'A valid email is required' });

  try {
    const { data, error } = await sb.from('donations').select('payment_id, subscription_id, amount, currency, purpose, method, status, created_at').eq('donor_email', email).order('created_at', { ascending: false }).limit(100);
    if (error) return res.status(500).json({ error: 'Could not load contribution history' });
    const rows = data || [];
    const autopaySubs = Array.from(new Set(rows.map((r) => r.subscription_id).filter(Boolean)));
    return res.status(200).json({ total: rows.length, payments: rows, autopay: { active: autopaySubs.length > 0, subscription_ids: autopaySubs } });
  } catch (e) { return res.status(500).json({ error: 'Could not load contribution history' }); }
}

// Monthly donor count only — no personal data. Used for the social-proof line.
async function handleStats(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;
  if (!rateLimit('stats:' + clientIp(req), 60, 60 * 1000).allowed) return tooMany(res);

  const sb = supabaseOrFail(res);
  if (!sb) return;

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  try {
    const { count, error } = await sb
      .from('donations')
      .select('payment_id', { count: 'exact', head: true })
      .gte('created_at', monthStart);
    if (error) return res.status(500).json({ error: 'Could not load contribution stats' });
    return res.status(200).json({ month: monthStart.slice(0, 7), count: count || 0 });
  } catch (e) { return res.status(500).json({ error: 'Could not load contribution stats' }); }
}

// Records the donor email for a Razorpay subscription. The email must come from
// a verified Supabase session so a caller cannot attach a subscription to an
// arbitrary person's address.
async function handleSubscribe(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;
  if (!rateLimit('subscribe:' + clientIp(req), 20, 60 * 1000).allowed) return tooMany(res);

  const sb = supabaseOrFail(res);
  if (!sb) return;

  const actorEmail = await verifiedEmail(sb, req);
  if (!actorEmail) return res.status(401).json({ error: 'Sign in to link a monthly seva subscription' });

  const body = await jsonBody(req);
  const subscriptionId = typeof body.subscription_id === 'string' ? body.subscription_id.trim() : '';
  if (!subscriptionId) return res.status(400).json({ error: 'subscription_id is required' });
  if (!/^sub_[A-Za-z0-9]+$/.test(subscriptionId)) return res.status(400).json({ error: 'Invalid subscription_id' });

  const claimed = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (claimed && claimed !== actorEmail) return res.status(403).json({ error: 'Email does not match the signed-in account' });

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : null;
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : null;

  try {
    const { error } = await sb.from('subscribers').upsert({ subscription_id: subscriptionId, donor_email: actorEmail, donor_name: name, donor_phone: phone, status: 'active' }, { onConflict: 'subscription_id' });
    if (error) return res.status(500).json({ error: 'Could not save subscription' });
    return res.status(200).json({ ok: true });
  } catch (e) { return res.status(500).json({ error: 'Could not save subscription' }); }
}

async function handlePlans(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  return res.status(200).json({ purposes: PURPOSES });
}

async function handleWebhook(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const rawBody = await readBody(req, 256 * 1024);
  const signature = req.headers['x-razorpay-signature'] || '';
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!verifySignature(secret, rawBody, signature)) return res.status(400).json({ error: 'Invalid signature' });
  let event;
  try { event = JSON.parse(rawBody || '{}'); } catch (e) { return res.status(400).json({ error: 'Invalid payload' }); }
  const row = mapWebhookToDonation(event);
  if (!row) return res.status(200).json({ received: true, ignored: true });
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) { console.error('Missing SUPABASE_URL or SERVICE_ROLE_KEY'); return res.status(500).json({ error: 'Server not configured' }); }
    const sb = createClient(supabaseUrl, serviceKey);
    if (row.method === 'auto' && !row.donor_email && row.subscription_id) {
      const { data: sub, error: subErr } = await sb.from('subscribers').select('donor_email, donor_name, donor_phone').eq('subscription_id', row.subscription_id).maybeSingle();
      if (!subErr && sub && sub.donor_email) { row.donor_email = sub.donor_email; row.donor_name = row.donor_name || sub.donor_name || null; row.donor_phone = row.donor_phone || sub.donor_phone || null; }
    }
    const { error } = await sb.from('donations').upsert({ ...row, webhook_raw: event }, { onConflict: 'payment_id' });
    if (error) { console.error('donations upsert error:', error.message); return res.status(500).json({ error: 'DB insert failed' }); }
    await sendTelegramAlert('Seva received: Rs ' + row.amount + ' (' + row.purpose + ') via ' + row.method);
    // Fire-and-forget: record this donation as a CRM income transaction.
    pushDonationToCrm(row).catch(() => {});
    return res.status(200).json({ received: true });
  } catch (e) { console.error('webhook processing error:', e.message); return res.status(500).json({ error: 'Processing failed' }); }
}

// ── Mirror a captured donation to the Trust CRM as a digital-credit (income)
// transaction. Best-effort — never blocks the user's donation. Reads
// CRM_WEBHOOK_URL / CRM_WEBHOOK_SECRET from the server environment (Vercel). ──
async function pushDonationToCrm(row) {
  const url = process.env.CRM_WEBHOOK_URL;
  const secret = process.env.CRM_WEBHOOK_SECRET;
  if (!url || !secret) return;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const base = url.replace(/\/$/, '');
    await fetch(base + '/api/webhooks/website-donation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Trust-Webhook-Key': secret },
      body: JSON.stringify({ donation: row }),
      signal: ctrl.signal,
    });
    clearTimeout(t);
  } catch (err) {
    console.error('[razorpay webhook] CRM donation push failed (non-fatal):', err.message);
  }
}
