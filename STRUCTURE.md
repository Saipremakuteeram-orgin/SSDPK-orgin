# Project Directory Structure — Sathya Sai Prema Kuteeram

This document describes the files and directories of the Sathya Sai Prema Kuteeram website project to help developers navigate and maintain the repository.

---

## 📂 Core Folder Structure

```text
SSDPK-orgin/
├── pages/                     # All HTML pages (served via Vercel rewrites)
│   ├── index.html             # Homepage (hero, flow tree, contact forms)
│   ├── about.html             # Mission, gurus, activities
│   ├── events.html            # Events calendar, brochures, reports, location
│   ├── gallery.html           # Interactive image gallery linked to events
│   ├── dashboard.html         # Member portal (digital card, daily blessings, admin console)
│   ├── discourse.html         # Weekly messages (Discourse) public view
│   ├── seva.html              # Seva contributions & Razorpay subscriptions
│   ├── trustees.html          # Board of Trustees
│   ├── login.html             # Sign-in (email/phone OTP, password)
│   ├── signup.html            # Member registration
│   └── reset-password.html    # Password recovery
├── api/                       ← Vercel Serverless Functions
│   ├── config.js              # Serves publishable Supabase credentials only
│   ├── chat.js                # Server-side Gemini proxy for the Sai AI chatbot
│   ├── notify-event.js        # Admin-only event notification emails
│   ├── send-welcome.js        # Authenticated welcome email on registration
│   ├── weekly-messages.js     # Weekly media upload/download, event report upload
│   ├── razorpay.js            # Dispatcher: order, payment-link, subscription, config,
│   │                          #   history, subscribe, plans, stats, webhook
│   ├── razorpay/              # Razorpay payload/signature helpers + Telegram alerts
│   └── shared/                ← Admin auth (_admin-auth), token auth (_auth),
│                                security helpers (_security), Telegram, validators
├── css/                       ← Theme & page styles
│   ├── theme.css              ← Main stylesheet (tokens, components)
│   ├── divine.css             ← Sacred/typography extras
│   ├── discourse.css          ← Weekly message card styling
│   ├── chatbot.css            ← Floating AI chatbot layout
│   └── trustees.css           ← Trustees page styling
├── js/                        ← Frontend logic
│   ├── main.js                ← Shared nav, auth redirects, DOM upgrades
│   ├── supabase-client.js     ← Supabase client singleton
│   ├── dashboard-app.js       ← Member dashboard + admin console
│   ├── discourse.js           ← Weekly messages rendering (+ thumbnail latency fix)
│   ├── seva.js                ← Seva page logic
│   ├── i18n.js              ← Internationalization (6 languages)
│   ├── chatbot.js             ← AI chatbot
│   ├── razorpay-helpers.js    ← Razorpay checkout helpers
│   └── mail-helpers.js        ← Email HTML builders
├── i18n/                      ← Locale JSON files (en, ta, hi, te, kn, ml)
├── assets/                    ← All static media, served from /assets/...
│   ├── brand/                 ← logo.jpg|avif|webp, favicon-16/32.png,
│   │                          #   apple-touch-icon.png, share-image.jpg
│   ├── images/                ← Site images (maha_periyava.png, sathya_sai_baba.png)
│   ├── quotes/                ← Optimized daily-blessings images (was image_for_quote/)
│   ├── audio/                 ← Audio assets
│   └── video/                 ← Video assets
├── meta/                      ← Crawler / browser metadata (rewritten to root URLs)
│   ├── robots.txt             ← Served at /robots.txt
│   ├── sitemap.xml            ← Legacy static copy (live /sitemap.xml → api/sitemap.js)
│   ├── feed.xml               ← RSS feed, served at /feed.xml
│   ├── site.webmanifest       ← PWA manifest, served at /site.webmanifest
│   └── llms.txt               ← LLM-readable site summary, served at /llms.txt
├── tests/                     ← Vitest test suite (224 tests)
│   └── setup.js               ← Test env shim (localStorage under Node 22+)
├── scripts/                   ← Maintenance scripts (e.g. purge-vercel-cache.js)
├── docs/superpowers/          ← Plans & design specs (agent-generated)
├── docs/reports/              ← Historical SEO audit reports (PDF/CSV)
├── .github/workflows/         ← CI tests + Supabase keep-alive
├── vercel.json                ← Rewrites (pages + API) and clean URLs
├── package.json               ← Dependencies & test scripts
├── vitest.config.mjs          ← Vitest config
├── .gitignore                 ← Git exclusion patterns
├── README.md                  ← Project overview
├── STRUCTURE.md               ← This file
├── bot/
│   ├── bot.py                 ← Telegram bot service (runs outside Vercel)
│   └── requirements.txt       ← Python dependencies for the bot
├── db/
│   └── supabase_donations.sql ← Donations schema (public reference)
```

### Public URLs never moved

Browsers, crawlers and social-card caches request some files at fixed paths
(`/robots.txt`, `/feed.xml`, `/site.webmanifest`, `/llms.txt`, `/logo.jpg`,
`/favicon-32.png`, `/share-image.jpg`, …). The files now live in `meta/` and
`assets/brand/`, and `vercel.json` rewrites the original paths onto them, so
every published URL keeps working while the repository root stays clean.

---

## 📑 Routing Notes

- Pages live in `pages/` but are reachable at both the new paths (`/about`, `/about.html`) and any legacy URLs via `vercel.json` rewrites.
- All API routes (`/api/...`) are mapped to their function files in `vercel.json`.

---

## 🧪 Testing

```bash
npm install
npm test
```