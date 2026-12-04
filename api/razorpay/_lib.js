// Shared helpers for razorpay serverless functions.
module.exports = {
  razorpayHeaders() {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    return {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(keyId + ':' + keySecret).toString('base64')
    };
  },
  parseJson(body) {
    try { return JSON.parse(body || '{}'); } catch (e) { return {}; }
  }
};