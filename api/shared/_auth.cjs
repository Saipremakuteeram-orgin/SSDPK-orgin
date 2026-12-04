'use strict';

const { bearerToken } = require('./_security.cjs');

// Verifies the caller's Supabase access token and returns the authenticated
// user ({ id, email }) or null. Never trust a user id/email sent in the body:
// only the token proves who is calling.
async function verifiedUser(sb, req) {
  const token = bearerToken(req);
  if (!token) return null;
  try {
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data || !data.user || !data.user.email) return null;
    return { id: data.user.id, email: data.user.email.trim().toLowerCase() };
  } catch (e) {
    return null;
  }
}

module.exports = { verifiedUser };
