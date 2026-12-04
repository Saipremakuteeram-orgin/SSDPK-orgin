// api/config.js — public runtime configuration for the browser.
// Only values that are SAFE TO EXPOSE belong here. The Supabase anon key is
// public by design (Row Level Security enforces access); server secrets such as
// GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY and the CRM secret must never be
// returned from this endpoint.

const { applyCors, enforceSameOrigin } = require('./shared/_security.cjs');

module.exports = async function handler(req, res) {
  if (!applyCors(req, res, 'GET, OPTIONS')) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!enforceSameOrigin(req, res)) return;

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return res.status(500).json({ error: 'Supabase is not configured on the server' });
  }

  return res.status(200).json({
    SUPABASE_URL: supabaseUrl,
    SUPABASE_ANON_KEY: supabaseAnonKey
  });
};
