# Site-Wide Two-Trust Umbrella Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every page, nav, title, meta, and flow on the site addresses both trusts (Trust A + Trust B) as one umbrella; the Trustees page is fully rebuilt for both trusts; /seva serves both trusts; the Trust A logo is replaced site-wide with the new master.

**Architecture:** Static HTML/CSS/i18n pass across all 15 pages (titles, metas, nav brand, dual content sections) plus one contained payments change: `js/seva.js` sends `trust: 'A'|'B'` and `api/razorpay.js` prefixes the existing `purpose` string with `Trust A Â·` / `Trust B Â·` (no DB schema change â€” Supabase `donations.purpose`, Telegram alert, and CRM mirror all inherit the trust tag). Trust A brand assets are regenerated from the new 4096Â² master in `1st trust logo/` (gitignored, precedent: `2nd trust/`); all references keep the same `/assets/brand/*` paths, so only bytes change.

**Tech Stack:** Plain HTML/CSS/JS, Vitest + jsdom, i18n JSON (en/ta/hi/te/kn/ml), sharp-cli (npx) for image regeneration, Vercel static hosting.

**Spec:** Plan-mode decisions recorded 2026-12-15 (user Q&A: whole-site scope; Trust B full activity detail user-supplied; restyle Trust A tree; seva applies to both trusts; nav/title everything dual). No separate spec file.

## Global Constraints

- No commits, pushes, or deploys unless the user asks (project policy) â€” no commit steps in tasks; final user-confirmed step only.
- Raw-string banned words in `tests/responsive.test.js`, `seva-sticky`, `dashboard-encoding`, `delink` must not be introduced anywhere.
- `js/main.js` runtime hooks untouched: `#navToggle`, `#navLinks`, `#langSwitcher`, `data-i18n` application.
- Every new user-visible string carries `data-i18n`; 6-locale key parity after every i18n change; no code comments; no new dependencies; no build step; no new fonts.
- `vercel.json`, `api/sitemap.js`, all `api/*` except `api/razorpay.js` remain byte-identical; all pages change only in: `<title>`/meta head block, nav-brand markup, and (per-task) body sections.
- Title format (all 15 pages): `<Page> â€” Sri Sai Dharma & Sri Maha Periyava Trusts`.
- Nav-brand: both logos side by side (`/assets/brand/logo.webp` + `/assets/2nd-trust/mahaperiyava logo.jpeg`, 32â€“40px); links unchanged.
- Seva trust travels as purpose prefix `Trust A Â· <purpose>` / `Trust B Â· <purpose>` â€” no Supabase schema change.
- `1st trust logo/` (4096Â² source PNG) is gitignored; derived files served from `assets/brand/`.

## Review Focus

1. **Every page's title/meta must name both trusts, and mojibake must be gone** â€” pinned by the all-pages scan suite in Task 1 (title dual + `Ã¢â‚¬` absence).
2. **Nav must dual-brand on all 15 pages without breaking mobile** â€” pinned by Task 1 nav assertions; visual/mobile confirmed in Task 9 browser pass.
3. **Seva `trust` param must be validated server-side and visible end-to-end** â€” pinned by API tests (valid A/B accepted and prefixed; invalid â†’ 400) in Task 8.
4. **New i18n keys must resolve and stay in 6-locale parity** â€” pinned by Task 1 i18n scan + parity suite, re-run in Task 3.
5. **Logo swap must hit every brand asset (logo, favicons, share-image) with correct dimensions** â€” pinned by Task 4 dimension/size assertions + gitignore assertion; visual confirmed in Task 9.

---

### Task 1: RED â€” site-wide contract (new `tests/umbrella-site.test.js`)

**Files:**
- Create: `tests/umbrella-site.test.js`

**Interfaces:**
- Consumes: none (writes the contract Tasks 2â€“8 must satisfy)
- Produces: suites below; uses existing `read()`/`fs` patterns from `tests/helpers.js` conventions

[x] **Step 1: Write the failing test file** with suites:

```js
// suite 1 â€” all 15 pages dual-brand titles
for each pages/*.html: <title> contains 'Sri Sai Dharma' AND 'Maha Periyava'

// suite 2 â€” no mojibake
for each pages/*.html: raw text contains no 'Ã¢â‚¬' sequences

// suite 3 â€” nav dual-brand
for each pages/*.html: nav contains '/assets/brand/logo.webp' AND '/assets/2nd-trust/mahaperiyava logo.jpeg'
  inside the <nav id="mainNav"> block

// suite 4 â€” trustees page both trusts
trustees.html contains: id="trust-a-section" AND id="trust-b-section";
  Trust B: home.trustB.name key, trustDeed.registrationNumber key,
  home.trustB.trustee1..trustee5 keys, home.trustB.contactEmail key;
  Trust A: settlor card (Shri S. Govindaraj) + 12 trustee cards (count .trustee-card >= 12)

// suite 5 â€” contact + about dual content
contact.html contains home.trustB.contactEmail data-i18n AND home.trustA.name data-i18n
about.html contains home.trustB.objective1..objective5 data-i18n

// suite 6 â€” seva trust selector
seva.html contains data-i18n="seva.trustLabel", data-i18n="seva.trustA", data-i18n="seva.trustB",
  and data-trust="A" + data-trust="B" elements;
  QR tab references /assets/bank/trust-a-qr.png AND /assets/bank/trust-b-qr.png

// suite 7 â€” i18n resolution + parity for new keys
every data-i18n in the pages touched by this plan resolves non-empty in en.json;
new keys [seva.trustLabel, seva.trustA, seva.trustB] present non-empty in all 6 locales;
trustees.pageSubtitle present non-empty in all 6 locales

// suite 8 â€” brand assets + gitignore
assets/brand/{logo.webp,logo.jpg,logo.avif,favicon-16.png,favicon-32.png,apple-touch-icon.png,share-image.jpg} exist;
'1st trust logo/' appears in .gitignore;
share-image.jpg dimensions parse to 1200x630 (JPEG SOF marker)
```

[x] **Step 2: Run to verify RED**

Run: `npx vitest run tests/umbrella-site.test.js`
Expected: FAIL â€” dual titles absent, mojibake present, nav single-logo, seva keys missing, gitignore missing; other files still pass.

### Task 2: Mojibake repair (9 pages)

**Files:** Modify `pages/{about,discourse,events,gallery,login,reset-password,seva,signup,trustees}.html`

- [x] **Step 1:** Replace every mojibake sequence (`Ã¢â‚¬â„¢`â†’`'`, `Ã¢â‚¬Å“`â†’`"`, `Ã¢â‚¬"`/`Ã¢â‚¬"`â†’`â€”`, `Ã¢â‚¬"`â†’`â€“`, etc.) with correct UTF-8 characters throughout each file (titles, metas, headings, body).
- [x] **Step 2:** Run `npx vitest run tests/umbrella-site.test.js` â€” mojibake suite GREEN (rest still red).

### Task 3: i18n keys Ã— 6 locales

**Files:** Modify `i18n/{en,ta,hi,te,kn,ml}.json`

- [x] **Step 1:** Add to `en.json`: `seva.trustLabel` = `Choose your seva trust`, `seva.trustA` = `Sri Sai Dharma Trust`, `seva.trustB` = `Maha Periyava Trust`.
- [x] **Step 2:** Update `trustees.pageSubtitle` in `en.json` to dual value: `Two trusts, one mission â€” 18 devoted souls serving Love All, Serve All.`; translate the 3 new keys + new subtitle in ta/hi/te/kn/ml (proper names as-is).
- [x] **Step 3:** Parity check â€” `node -e` flat-key comparison Ã—6: 0 missing, 0 extra; umbrella-site i18n suite GREEN.

### Task 4: Replace Trust A logo (new brand assets)

**Files:** Regenerate `assets/brand/{logo.jpg,logo.webp,logo.avif,favicon-16.png,favicon-32.png,apple-touch-icon.png,share-image.jpg}` from `1st trust logo/prema kuteram high qualtiy.png`; Modify `.gitignore`

**Interfaces:**
- Consumes: source PNG (4096Â², 24bpp white background)
- Produces: same paths as before (references unchanged); Task 1 suite 8 pins dimensions + gitignore

- [x] **Step 1: Write failing assertions already in Task 1 suite 8** (they are RED now â€” old share-image dimensions/`1st trust logo/` gitignore). Also record current `logo.webp` byte size; add assertion in suite 8 that `logo.webp` size differs from the pre-swap size constant (pins the regeneration).
- [x] **Step 2: Run** `npx vitest run tests/umbrella-site.test.js` â€” suite 8 FAIL (expected).
- [x] **Step 3: Generate assets** via `npx -y sharp-cli`:
  - logo.jpg / logo.webp / logo.avif: resize 1024Ã—1024 (cover), quality defaults
  - apple-touch-icon.png: 180Ã—180; favicon-32.png: 32Ã—32; favicon-16.png: 16Ã—16
  - share-image.jpg: compose 1200Ã—630 white canvas, new logo scaled to 560px height, centered (sharp composite)
- [x] **Step 4: Add `1st trust logo/` to `.gitignore`** (precedent: `2nd trust/`).
- [x] **Step 5:** Run suite 8 â†’ GREEN; visual spot-check one PNG via read tool.

### Task 5: Titles + metas + nav on all 15 pages

**Files:** Modify all `pages/*.html` head blocks + nav-brand markup

- [x] **Step 1:** Set `<title>` on every page to `<Page> â€” Sri Sai Dharma & Sri Maha Periyava Trusts` (page word unchanged: Home/About/â€¦ per existing).
- [x] **Step 2:** Update `meta name="description"`, `og:title`, `og:description`, `twitter:title`, `twitter:description` on public pages (all except login/signup/reset-password/dashboard keep existing description but gain dual og/twitter titles) to mention both trusts.
- [x] **Step 3:** Nav-brand on all 15 pages: keep first logo + SSPK text; add second `<img src="/assets/2nd-trust/mahaperiyava logo.jpeg" alt="Sri Maha Periyava Dharma Samrakshana Prema Kuteeram Trust logo" width="32" height="32">` beside it.
- [x] **Step 4:** Run `npx vitest run tests/umbrella-site.test.js` â€” suites 1 + 3 GREEN.

### Task 6: `contact.html` + `about.html` dual content

- [x] **Step 1 (contact):** Replace single contact block with two trust contact cards: Trust A (`home.trustA.name`, office `No.104, Mettu Street, Karur â€“ 639001` hardcoded as today, email/phone as today) and Trust B (`home.trustB.name` + `trustDeed.officeAddress` + `home.trustB.contactEmail` + `home.trustB.contactPhone`, all `data-i18n`).
- [x] **Step 2 (about):** Append section `id="trust-b-objectives"` after Publications: identity (`home.trustB.name` + `home.trustB.tagline`) + 5 objective cards (`home.trustB.objective1..5` titles + `objective1Text..5Text` bodies, all wired).
- [x] **Step 3:** Run umbrella-site suite â€” suites 5 + 7 GREEN; full `npm test` still green.

### Task 7: `trustees.html` full rebuild (both trusts, restyled)

**Files:** Modify `pages/trustees.html`, `css/theme.css` (only if a small addition is needed â€” reuse existing `.spec-table`/`.trust-identity`/`.trust-grid`)

- [x] **Step 1:** Page header â†’ dual umbrella: eyebrow/title `trustees.pageTitle` (value stays `Board of Trustees`), subtitle `trustees.pageSubtitle` (new dual value), two identity mini-cards (Trust A + Trust B names).
- [x] **Step 2:** Stats bar â†’ umbrella: 2 Trusts, 18 Board Members, 2 Trust Deeds, 2026 Established (labels hardcoded English, matching current stat pattern).
- [x] **Step 3:** `id="trust-a-section"`: restyled identity (`trust-identity` + `.spec-table` reusing `home.trustA.*` keys) + existing settlor node + 12 `.trustee-card` activity tree preserved (expand/collapse JS intact, cards restyled to match theme cards).
- [x] **Step 4:** `id="trust-b-section"`: identity + `.spec-table` (reg/date via `trustDeed.*`, settlor `home.trustB.trustee1`, trustees `home.trustB.trustee2..5`, office `trustDeed.officeAddress`, contact `home.trustB.contactEmail/Phone`) + 5 trustee cards (name = `home.trustB.trusteeN`; structure `trustee-card` with detail area reserved for activity pills â€” data arrives in Task 10).
- [x] **Step 5:** Update head metas/JSON-LD of trustees.html to dual-brand (Organization json-ld gains alternateName for Trust B); run umbrella-site suite â€” suite 4 GREEN; full `npm test` green.

### Task 8: `/seva` serves both trusts (frontend + API)

**Files:** Modify `pages/seva.html`, `js/seva.js`, `api/razorpay.js`; tests: existing razorpay/seva test files

**Interfaces:**
- Produces: request body field `trust: 'A' | 'B'` on `/api/razorpay/order`, `/payment-link`, `/subscription`; server prefixes `purpose` with `Trust A Â· ` / `Trust B Â· `; invalid/missing trust â†’ 400 `{ error: 'Invalid trust' }`

- [x] **Step 1 (RED):** Extend existing razorpay API tests: valid `trust:'A'` â†’ purpose starts `Trust A Â· `; `trust:'B'` â†’ `Trust B Â· `; `trust:'X'` or missing â†’ 400. Add seva test: selector markup + `data-trust` elements exist.
- [x] **Step 2:** Run those tests â†’ FAIL.
- [x] **Step 3:** `pages/seva.html`: trust selector above tabs (`data-i18n="seva.trustLabel"`, two buttons `data-trust="A"/"B"` with `seva.trustA/LabelB` keys, default A, `aria-pressed`); QR tab shows selected trust's QR + bank lines (toggle `src`/`data-i18n` between `bank.trustA.*` and `bank.trustB.*` keys).
- [x] **Step 4:** `js/seva.js`: selected-trust state (default `'A'`), sent on order/payment-link/subscription bodies; QR tab swaps image + field keys on selection.
- [x] **Step 5:** `api/razorpay.js`: validate `trust` âˆˆ {A,B} (default `'A'` when absent for backward compat), prefix purpose in `buildOrderPayload`/`buildPaymentLinkPayload`/subscription payload paths.
- [x] **Step 6:** Run razorpay + seva tests â†’ GREEN; full `npm test` green.

### Task 9: Full suite + real-browser verification + memory

- [ ] **Step 1:** `npm test` â†’ all files green (22+ files).
- [ ] **Step 2:** Serve root; agent-browser at 1280: index (new logo in nav/hero), trustees (both sections + restyled tree), contact, about, seva (trust switch changes QR); `?lang=ta` zero missing-key warnings; mobile 390: nav both logos fit, no overflow; screenshots to workspace.
- [ ] **Step 3:** Update `.ai/STATE.md`, `.ai/HANDOVER.md`, plan checkboxes, ledger; report to user (commits only if asked).

### Task 10: BLOCKED on user â€” Trust B trustee activity data

Per Trust B trustee: activity groups + pills (Trust A style). Inserts into reserved detail areas from Task 7 Step 4.

### Task 11: BLOCKED on user â€” homepage bank data (carried)

Real account holder/number/IFSC/bank+branch + real QRs per trust (replaces `PENDING` tokens; suite 7 of `tests/umbrella.test.js` updated).
