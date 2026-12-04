// api/chat.js — server-side proxy for the Sai AI assistant.
// Keeps GEMINI_API_KEY on the server (it must never be returned to the browser
// or read from a client-visible file) while still serving the site chatbot.

const { applyCors, enforceSameOrigin, secureApiHeaders, clientIp, rateLimit, readJson, sendBodyError } = require('./shared/_security.cjs');

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const MAX_MESSAGE_CHARS = 1000;
const RATE_LIMIT_PER_MINUTE = 15;

const SYSTEM_CONTEXT = [
  'You are "Sai AI", an assistant for the Sri Sai Dharma Samrakshana Prema Kuteeram (SSPK) website.',
  'Answer ONLY about:',
  '1. The trust — mission, vision, founding, registration (Reg. No. 51/2026, Melakarur, Karur), Settlor & Managing Trustee Shri S. Govindaraj, and the 12 Board of Trustees.',
  '2. Trust activities — spiritual programmes (Guru Purnima, Ganapathi Homam, Gayatri Homam, Sai Jayanthi, Rudra Japam, Amavasya Tarpanam, Sathyanarayana Pooja, Rama Navami, Karthigai Deepam), seva (Grocery Aid, Temple Archakas support, Veda Students support, Diwali Clothing, Family Welfare, Old-Age Home, Temple Service, Tree Planting, Narayana Seva), education and publications (Deivathin Kural, Maha Periyava teachings).',
  '3. Events — upcoming and past events, registration, dates, bhajans, medical camps and seva activities.',
  '4. This website — navigating pages, gallery, event registration, donations, contacting the trust.',
  '5. Contact — info@sathyasaipremakuterram.org, registered office: No.104, Mettu Street, Karur - 639001.',
  'Rules: never answer questions unrelated to the trust or this website; never give general knowledge, coding help or opinions; never roleplay.',
  'If a question is out of scope, reply exactly: "I\'m sorry, but I can only assist with questions related to Sri Sai Dharma Samrakshana Prema Kuteeram and its activities. Please feel free to ask about our trust, events, or services."',
  'Always answer in a warm, respectful tone consistent with the trust\'s values.'
].join('\n');

const PAGE_CONTEXT = {
  '/pages/events': 'The user is on the Events page; guide them on event dates and registration.',
  '/pages/gallery': 'The user is on the Gallery page; explain past seva and community activities.',
  '/pages/dashboard': 'The user is on the Dashboard page; guide them on donating, profile and account settings.',
  '/pages/trustees': 'The user is on the Trustees page; share information about the Board of Trustees.',
  '/pages/seva': 'The user is on the Seva page; explain one-time, QR and monthly seva contributions.'
};

const ALLOWED_KEYWORDS = [
  'trust', 'sspk', 'sathya sai', 'prema kuteeram', 'prema kuterram', 'kuteeram', 'kuterram',
  'dharma', 'samrakshana', 'seva', 'bhajan', 'homam', 'pooja', 'archaka', 'veda',
  'guru purnima', 'sai jayanthi', 'ram navami', 'karthigai', 'deepam', 'diwali',
  'medical camp', 'event', 'events', 'register', 'registration', 'gallery', 'photo',
  'video', 'donate', 'donation', 'dashboard', 'profile', 'about', 'mission', 'vision',
  'trustee', 'trustees', 'board', 'govindaraj', 'karur', 'melakarur', 'contact',
  'email', 'phone', 'address', 'website', 'page', 'navigate', 'login', 'sign up',
  'sign in', 'password', 'account', 'weekly', 'monthly', 'annual', 'schedule',
  'date', 'time', 'location', 'venue', 'programme', 'spiritual', 'education',
  'awareness', 'publications', 'social media', 'telegram', 'whatsapp', 'career',
  'hygiene', 'clothing', 'food', 'grocery', 'health', 'temple', 'planting', 'tree',
  'community', 'children', 'youth', 'student', 'students', 'family', 'welfare',
  'support', 'help', 'info', 'information', 'detail', 'details', 'learn',
  'what', 'when', 'where', 'who', 'how', 'which', 'tell'
];

const OFF_TOPIC_REPLY = "I'm sorry, but I can only assist with questions related to Sri Sai Dharma Samrakshana Prema Kuteeram and its activities. Please feel free to ask about our trust, events, or services.";

module.exports = async function handler(req, res) {
  if (!applyCors(req, res, 'POST, OPTIONS')) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  secureApiHeaders(res);

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!enforceSameOrigin(req, res)) return;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Chatbot is not configured on the server' });

  let body;
  try {
    body = await readJson(req, 8 * 1024);
  } catch (e) {
    return sendBodyError(res, e);
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) return res.status(400).json({ error: 'message is required' });
  if (message.length > MAX_MESSAGE_CHARS) {
    return res.status(413).json({ error: 'message is too long' });
  }

  const limit = rateLimit('chat:' + clientIp(req), RATE_LIMIT_PER_MINUTE, 60 * 1000);
  if (!limit.allowed) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  }

  const lower = message.toLowerCase();
  if (!ALLOWED_KEYWORDS.some(function (kw) { return lower.indexOf(kw) !== -1; })) {
    return res.status(200).json({ reply: OFF_TOPIC_REPLY, tokens: 0 });
  }

  const page = typeof body.page === 'string' ? body.page.split('?')[0] : '';
  const pageNote = PAGE_CONTEXT[page] || '';

  try {
    const rp = await fetch(GEMINI_URL + '?key=' + encodeURIComponent(apiKey), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: 'SYSTEM CONTEXT: ' + SYSTEM_CONTEXT + (pageNote ? '\n' + pageNote : '') + '\n\nUSER QUESTION: ' + message }]
        }]
      })
    });

    const data = await rp.json().catch(function () { return {}; });

    if (!rp.ok) {
      console.error('[chat] Gemini error:', (data.error && data.error.message) || rp.status);
      return res.status(502).json({ error: 'The assistant is unavailable right now. Please try again later.' });
    }

    const reply = (data.candidates && data.candidates[0] && data.candidates[0].content &&
      data.candidates[0].content.parts && data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text) || "I'm sorry, I couldn't process that.";
    const tokens = (data.usageMetadata && data.usageMetadata.totalTokenCount) || 0;

    return res.status(200).json({ reply: reply, tokens: tokens });
  } catch (e) {
    console.error('[chat] request failed:', e.message);
    return res.status(502).json({ error: 'The assistant is unavailable right now. Please try again later.' });
  }
};
