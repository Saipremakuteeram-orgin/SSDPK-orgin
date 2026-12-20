# Project State — SSDPK-orgin

> ProjectMemory snapshot. Captured **2026-12-14** as the current reference state.
> Keep this file factual; record session-to-session continuity in `HANDOVER.md`.

## Snapshot metadata

| Field | Value |
|---|---|
| Snapshot date | 2026-12-14 |
| Branch | `main` (backup: `backup/main-2026-12-14`; active work: `redesign/website-2026-12-14`) |
| HEAD commit (`redesign/website-2026-12-14`) | `b011050` (feat(homepage): rebuild index as pure two-trust umbrella page) |
| HEAD commit (`main`, production) | `6f982b871e03379fb44bdde6e0479d27d8c717cc` (2026-12-04) |
| Working tree | Clean except untracked `.ai/` + `AGENTS.md` (kept local by decision) |
| Remote `origin` | `https://github.com/Saipremakuteeram-orgin/SSDPK-orgin.git` (branch pushed through `b011050`) |
| Vercel preview | `https://ssdpk-orgin-fuybs92ph-sk143sathyabusiness-projects.vercel.app` (id `dpl_ALdXVExs74MVrvexK3vbqMLEw9Tp`, READY, environment=preview, protected; production untouched) |
| Test baseline | `npm test` → 21 files / 239 tests passed (2026-12-14, post homepage rebuild) |

## Branch strategy (2026-12-14)

- `main` stays as the **old/original** website and tracks `origin/main` at `6f982b8`.
- `backup/main-2026-12-14` was created from `main` and pushed to
  `origin` as a full remote backup (new branch, tracking set).
- `redesign/website-2026-12-14` was created from `main` and checked out locally;
  **all redesign work happens here**. Pushed to `origin` (commits `8795c6a`,
  `0108bf8`) and deployed as a Vercel **preview**; `main` still serves the old
  site in production.
- `.ai/` and `AGENTS.md` remain untracked and carry across branches.

## Project overview

Sri Sai Dharma Samrakshana Prema Kuteeram — a public charitable trust website.
Static, multi-language frontend; serverless API on Vercel; Supabase for auth,
database and realtime; Razorpay for donations/subscriptions; a Python Telegram
bot runs outside Vercel. All rights reserved by the Trust (© 2026).

## Tech stack

- **Frontend:** plain HTML, CSS, JavaScript (no framework build step). Tailwind
  is referenced in docs but there is no build pipeline in `package.json`.
- **Dependencies:** `@supabase/supabase-js`, `@vercel/analytics`, `busboy`.
- **Dev/test:** `vitest`, `jsdom`; scripts `test`, `test:watch`, `test:coverage`,
  `purge-cache`.
- **Deployment:** Vercel (serverless functions + rewrites in `vercel.json`).
- **Backend:** Supabase (Auth, Database, Realtime); `db/supabase_donations.sql`
  is the only committed SQL schema.
- **Payments:** Razorpay (one-time donations + subscriptions).
- **Automation:** Telegram bot (`bot/bot.py`), serverless notification endpoints.
- **i18n:** 6 locales — `en`, `ta`, `hi`, `te`, `kn`, `ml` (`i18n/*.json`).

## Directory / code map

| Path | Role |
|---|---|
| `pages/` | All 15 HTML pages (index, about, events, gallery, dashboard, discourse, seva, trustees, contact, login, signup, reset-password, privacy, terms, trust-deed) |
| `api/` | Vercel serverless functions: `chat.js`, `config.js`, `notify-event.js`, `razorpay.js`, `send-welcome.js`, `sitemap.js`, `weekly-messages.js`, `_mail.js` |
| `api/razorpay/` | `_helpers.cjs`, `_lib.js`, `_telegram.js` |
| `api/shared/` | `_admin-auth.cjs`, `_auth.cjs`, `_security.cjs`, `_telegram-bot.cjs`, `_weekly-common.cjs` |
| `css/` | `theme.css` (global tokens/components), `divine.css`, `discourse.css`, `chatbot.css`, `trustees.css`, `critical.css` |
| `js/` | `main.js`, `supabase-client.js`, `dashboard-app.js`, `discourse.js`, `seva.js`, `i18n.js`, `chatbot.js`, `razorpay-helpers.js`, `mail-helpers.js`, `seo-inject.js`, `share.js` |
| `i18n/` | Locale JSON files (en, hi, kn, ml, ta, te) |
| `assets/` | `brand/` (logo jpg/avif/webp, favicons, share image), `images/`, `quotes/`, `audio/`, `video/` |
| `meta/` | `robots.txt`, `sitemap.xml` (legacy; live one is `api/sitemap.js`), `feed.xml`, `site.webmanifest`, `llms.txt` |
| `tests/` | 21 Vitest files + `helpers.js`, `setup.js` (localStorage shim under Node 22+) |
| `scripts/` | `bump-theme-css.js`, `purge-vercel-cache.js` |
| `bot/` | `bot.py`, `requirements.txt` (Python Telegram bot, runs outside Vercel) |
| `db/` | `supabase_donations.sql` (public reference schema) |
| `docs/superpowers/` | Agent-generated plans and specs (older ones gitignored) |
| `docs/reports/` | Historical SEO audit reports (PDF/CSV) |
| `.github/workflows/` | `ci.yml` (tests), `supabase-keep-alive.yml` |
| `graphify-out/` | `graph.json` knowledge graph (gitignored, locally present) |

## Design artifacts (2026-12-14)

- Spec: `docs/superpowers/specs/2026-12-14-two-trust-umbrella-site-design.md` — approved design for the two-trust umbrella site.
- Plan: `docs/superpowers/plans/2026-12-14-two-trust-umbrella-site-plan.md` — implementation plan (7 tasks).
- Second trust (Sri Maha Periyava Dharma Samrakshana Prema Kuteeram Trust) content extracted via OCR from `2nd trust\trust pdf\Sri Maha Periyava Dharma Samrakshana Prema Kuteeram TRUST Deed.pdf`; assets in `2nd trust\` copied to `assets/2nd-trust/`.
- Implementation status (2026-12-14, committed as `8795c6a` + `0108bf8` and pushed on branch `redesign/website-2026-12-14`): system font stack (Comic Sans @font-face removed from `css/theme.css` and `css/divine.css`), token unification in `css/critical.css` + `css/theme.css`, homepage Trust B block (inside `<main>`, spec order: Trust A → Trust B → shared sections), shared Explore section extended to 8 cards (About/Trustees/Gallery/Events/Discourse/Seva/Contact wired + Support Us), new `pages/trust-deed.html` (+ vercel.json rewrites and CSP cleanup), `assets/2nd-trust/` assets (absolute `/assets/` srcs), full `data-i18n` wiring for all new strings (`home.trustB.*` incl. objective texts, `home.shared.*`, `trustDeed.*`, `footer.trustNames`, `footer.trustDeedLink`) in all 6 locale files, footer updates on all 15 pages (both trust names, Trust Deed link, both-trust copyright), `/trust-deed` in sitemap.js + sitemap.xml + llms.txt (with Second Trust blurb), `2nd trust/` gitignored. Regression tests: `tests/umbrella.test.js` (7 tests incl. section-order + i18n-wiring assertions). `npm test` → 21 files / 232 tests passed. Real-browser verification via agent-browser: section order, i18n switch (0 missing-key warnings, 54 wired elements), mobile nav toggle at 390px, Trust B images load, Trust B + Explore screenshots. i18n translations for all new keys applied in ta/hi/te/kn/ml (29 keys × 5 locales; proper nouns/legal facts as-is; parity 136 keys × 6 locales). `.vercelignore` extended (`2nd trust/`, `.ai/`, `AGENTS.md`) so confidential sources never upload. Vercel **preview** deployed: `https://ssdpk-orgin-ojza1evlp-sk143sathyabusiness-projects.vercel.app` (id `dpl_BRxBHRyG364bGRWMrkNNqoJgiVhN`, target=preview, protected by Vercel Authentication; production untouched).

- **Homepage umbrella rebuild (2026-12-14, committed `b011050` + pushed + preview-deployed — Tasks 1–8 of plan complete):**
  Spec `docs/superpowers/specs/2026-12-14-homepage-umbrella-rebuild-design.md`,
  plan `docs/superpowers/plans/2026-12-14-homepage-umbrella-rebuild-plan.md` (9 tasks).
  `pages/index.html` `<main>` replaced with pure two-trust layout: hero (both trust names +
  tagline + both logos) → Trust A block (5-row spec table, bank card, QR, `/seva`) →
  Trust B block (7-row spec table reusing `trustDeed.*`, bank card, 5 objective cards,
  deed/privacy/terms links) → Explore (8 cards). All legacy homepage sections removed.
  New i18n keys: `home.umbrella.*`, `home.trustA.*` (10), 7 extra `home.trustB.*` labels,
  top-level `bank.*` (6 labels + `trustA/B.{holder,number,ifsc,bankBranch}` = literal
  `PENDING`, test-enforced) — parity 0 missing / 0 extra across 6 locales.
  CSS appended to `css/theme.css`: `.spec-table`/`.bank-card`/`.trust-grid`/`.trust-identity`/
  `.hero-*` + 768px stacking; hero h1 `clamp(26px,3.2vw,42px)`, identity left-aligned
  desktop / centered mobile. Placeholder QRs `assets/bank/trust-a-qr.png` +
  `trust-b-qr.png` (real UPI data pending — Task 9). `tests/umbrella.test.js` rewritten
  (8 suites, 14 tests). Real-browser verified (desktop 1280, mobile 390, `?lang=ta`,
  0 missing-key warnings, overflowX 0). Committed as `b011050` (base `0108bf8`),
  pushed, preview-deployed (`dpl_ALdXVExs74MVrvexK3vbqMLEw9Tp`); smoke-tested live
  (hero/trust-a/trust-b/explore + QR present, legacy ids absent). Task 9 (real bank
  data) still pending the user.

## Architecture notes

- Pages live in `pages/` but are reachable at clean URLs via `vercel.json`
  rewrites (e.g. `/about`, `/about.html`). All `/api/...` routes are mapped to
  their function files there.
- Fixed public URLs (`/robots.txt`, `/feed.xml`, `/site.webmanifest`, `/llms.txt`,
  `/logo.jpg`, `/favicon-32.png`, `/share-image.jpg`, …) are rewritten by
  `vercel.json` onto files in `meta/` and `assets/brand/`; the published URLs
  never moved.
- `api/config.js` serves publishable Supabase credentials only; all secret
  handling stays server-side in the gitignored helpers.
- Weekly discourse/media upload and event notifications flow through
  `api/weekly-messages.js`, `api/notify-event.js`, `api/shared/_weekly-common.cjs`.
- Test suite covers chatbot, dashboard encoding, delink, discourse, donate flow,
  i18n, mail helpers, main, Razorpay helpers/API, responsive, SEO injection,
  seva calculator/sticky/main, share, sitemap, social proof, Supabase client,
  weekly messages API.

## Conventions / gotchas

- No code comments unless the user asks; follow existing patterns.
- Most `api/*` server sources are gitignored as confidential — do not expose.
- `.env` is ignored and must never be read/printed/committed; `.env.example` is
  the safe reference.
- Tests emit harmless Node `localStorage` experimental warnings (handled by
  `tests/setup.js`).
- Frontend work requires the global frontend skills and real-browser verification.
- Use graphify before broad grep; run `graphify update .` after code changes.

## Recent history (at snapshot)

- `6f982b8` refactor(structure): clear the project root
- `a2b4749` refactor(structure): group media under assets/ and move bot/schema out of root
- `4d35054` fix(security): stop secret leaks and harden API endpoints
- `e4c9429` fix(mobile): unify nav height and add slide-in mobile menu
- `86ef393` fix(mobile): force nav hidden on phones with !important
- `ed1a960` feat(mobile): add touch-friendly UX optimization across all pages
- `120f4d8` fix: run CRM event push before email + raise notify-event maxDuration to 60s

## Donor register status (local, 2026-12-16)

- Base: edesign/website-2026-12-14 @ 7656e7f (no commit/push/deploy). Working tree has uncommitted donor-register changes.
- Phase 1 (green): donor register schema/API/export/public page/i18n/rewrites/footer/dashboard Donors tab.
- Phase 4 (mostly wired): pi/donors.js handles receipt download (/receipt/:token, optional HMAC exp/sig) and admin receipt-send action (POST /api/donors?action=receipt). Receipt snapshot/number/PDF/email via pi/donors/_receipt*.cjs; delivery seam pi/donors/_deliver.cjs (default email, skips without RESEND_API_KEY); CRM mirror pi/donors/_crm.cjs posts ${CRM_WEBHOOK_URL}/api/webhooks/website-donation with X-Trust-Webhook-Key (best-effort). ercel.json rewrites /receipt/:token.
- Phase 2 (wired, needs external setup): pi/donors/_export-store.cjs rebuilds/uploads TrustA.xlsx/TrustB.xlsx to Supabase storage bucket donor-exports (upsert). pi/donors.js calls fterMutation on create/update/delete (delete rebuilds both trusts when row unknown).
- Phase 3 (wired, needs external setup): pi/donors/_sheets.cjs posts upsert/delete row payload to DONOR_SHEETS_WEBHOOK_A/_B (best-effort).
- Env placeholders added to .env.example for receipt signing/origin/delivery, trust 80G identity fields, and donor Sheets webhooks.
- Tests: 
pm test -> 34 files / 399 tests passed (2026-12-16). Dashboard donors test updated for receipt action URL.
- Blockers/pending config: Supabase donor-exports bucket+policies; deploy Apps Script webhooks + set DONOR_SHEETS_WEBHOOK_A/_B; set RECEIPT_SIGNING_SECRET, PUBLIC_SITE_ORIGIN, TRUST_*_*, and Resend/CRM envs in Vercel; CRM smoke test; real admin browser verification; Trust B per-trustee activity details; homepage/seva bank data + real QRs (PENDING). Trust A reg-data conflict remains unresolved (flag in report; do not guess).
- Risk: 
pm audit reports 14 vulns (7 moderate, 5 high, 2 critical) via exceljs transitive deps; no 
pm audit fix --force without approval.

## Option 1 (free-forever, 2026-12-16)
- User selected Option 1: do not use Supabase storage bucket for donor exports (avoid fill/cost risk).
- pi/donors/_export-store.cjs now skips unless DONOR_EXPORT_STORAGE_ENABLED=true (default off). After-mutation hook remains non-fatal.
- Primary no-cost records: Supabase DB donor_contributions + admin on-demand export endpoint /api/donors/export?trust=A|B + Google Sheets webhook sync.

## Email delivery (2026-12-19)

- Resend domain `saidharmasamrakshanapremakuteeram.qzz.io` (id `59453c90-1e6a-4dc9-84db-ee3debeaf10e`, region us-east-1): **verified**; sending and receiving capabilities enabled. Six records verified (DKIM TXT, SPF TXT+MX on `send`, SPF CNAME on `support`, root MX `receive.forge.rmta.net`, tracking CNAME on `mail`); DMARC TXT `v=DMARC1; p=none;` present.
- DNS zone `saidharmasamrakshanapremakuteeram.qzz.io` lives in Cloudflare (`gwen.ns.cloudflare.com`, `lamar.ns.cloudflare.com`). The wrangler OAuth login on this machine only sees `atlasppcworkflow.dpdns.org` and `saidesignandcreation.dpdns.org`, so DNS edits for the qzz.io zone must go through its own panel or a scoped API token.
- Local `.env`: `RESEND_FROM_NAME=Sathya Sai Prema Kuteeram`, `RESEND_FROM_EMAIL=noreply@mail.saidharmasamrakshanapremakuteeram.qzz.io`. `.env.example` still documents `info@sathyasaipremakuterram.org` (different, unverified domain).

## Trustees redesign (2026-12-20)

- `pages/trustees.html` rebuilt as a two-trust directory: page header jump links, toolbar (search + trust segmented filter + 6 responsibility chips + live count + clear filters + expand all), "Responsibilities at a glance" wing index (6 rows with names + counts), then Trust A block (spec table with PENDING reg data, settlor card, 12 trustee cards) and Trust B block (spec table, 5 trustee cards with pending-responsibility notice, trust deed link).
- Markup contract: every trustee is `article.trustee-card[data-filterable][data-trust=a|b][data-wings="..."]`; 17 total (test requires >= 12). Cards are accessible disclosures: `h3.card-head > button.card-toggle[aria-expanded][aria-controls]` plus `div.card-panel[hidden]`. Panels ship `hidden` in markup and a `<noscript>` style opens them.
- `js/trustees.js` (new) owns filtering (search over name/role/duty text, trust filter, responsibility filter), section counts, empty states, disclosure toggles, expand/collapse all, `#hash` deep-links, and Escape handling. Wing index rows open matching cards and scroll to the board.
- `css/trustees.css` rewritten for the new classes; per-wing color sets `.wing-spiritual/-seva/-education/-communications/-publications/-administration` expose `--wing-color/--wing-bg/--wing-fg/--wing-border`. Toolbar is `position: relative` (not sticky) so anchors land below the fixed nav.
- i18n: new `trusteesUi.*` group (29 keys) in all 6 locales; `trustees.pageTitle/pageSubtitle` and `nav.trustees` corrected in ta/hi/te/kn/ml (previous values were mistranslations).
- Header jump links are a `div role="navigation"`, not `<nav>`, because the global `nav { position: fixed }` rule in theme.css hijacks any `<nav>`.
- Loader: trustees page now links `/css/critical.css` and dismisses `#loader` (it previously did neither). Ten other pages still reference `#loader` without dismissing it: about, dashboard, discourse, events, gallery, login, reset-password, seva, signup, trustees(fixed).
- Tests: 34 files / 400 tests pass (donors-api first run timed out under load, passes on retry).
- Local preview servers used for verification: ports 8099/8101. agent-browser cached en.json on 8099; use a fresh port or cache-busted URL.

## Push + preview deploy (2026-12-20)

- Branch `redesign/website-2026-12-14` pushed to origin: `7656e7f` -> `dbfcecc` (two commits: `a52dea3` trustees directory + donor-register work, `dbfcecc` memory/docs). Remote SHA confirmed equal to local.
- `.ai/` and `AGENTS.md` are now tracked (per user instruction) in `dbfcecc`.
- Vercel preview deployment `dpl_JCiLkhvmR78GhTGiGpuYogWLjAHk`, target `preview`, status Ready, 14s build, at `https://ssdpk-orgin-p6zl67spg-sk143sathyabusiness-projects.vercel.app`. Functions built: api/chat, api/config, api/donors, api/donors/export, api/notify-event.
- Deployment Protection: previews redirect (302) to `vercel.com/sso-api`, so anonymous curl/agent-browser cannot read the page. The older preview `ssdpk-orgin-fuybs92ph-...` behaves the same, so this is project-wide, not new. Verifying the protected page requires either the owner's browser session or a `vercel project token` OIDC header (`x-vercel-trusted-oidc-idp-token`); token minting was blocked by the auto-mode classifier and not retried.
- No production deploy was made. `vercel deploy --prod` remains available but unapproved.
