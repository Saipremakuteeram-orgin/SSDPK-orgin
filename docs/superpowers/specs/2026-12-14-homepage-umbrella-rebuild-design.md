# Design: Homepage Umbrella Rebuild — Both Trusts + Bank Details

**Date:** 2026-12-14 · **Status:** design approved in chat (Approach A); awaiting spec review
**Supersedes homepage layout of:** `docs/superpowers/specs/2026-12-14-two-trust-umbrella-site-design.md` (homepage sections only; all other decisions there still stand)

## Problem

The main URL (`/`, `pages/index.html`) is still a Trust A–centric page carrying nine
legacy sections (what-is-sspk, how-we-serve, how-to-join, donation-impact, voices,
comparison, faq, takeaways, …) alongside the newer Trust B block. The site's purpose is
now a single umbrella presenting **both** trusts with their full specifications, and
neither trust's bank details (account number, IFSC, bank/branch, QR) exist anywhere in
the repo — donations are Razorpay-only today.

## Goals

1. `/` becomes a **pure two-trust umbrella page** (Approach A): both trust identities,
   full specs, and per-trust bank details with QR — nothing else.
2. Show, per trust: account holder name, account number, IFSC, bank + branch, and a
   scannable QR image, plus a link to give online (Razorpay via `/seva`).
3. Keep every other page reachable (nav + footer + Explore cards); only the homepage
   content changes.
4. Full i18n parity (6 locales), green test suite, real-browser verification.

## Non-goals

- No new routes/pages; `/trust-deed`, `/seva`, `/about`, etc. unchanged.
- No backend, API, `vercel.json`, or Razorpay flow changes.
- No JS copy-to-clipboard buttons for account numbers (plain selectable text).
- No production (`main`) deploy — preview only, unless the user later approves.
- No changes to other pages' content or footers.

## Decisions

- **Approach A (user-approved):** rebuild `pages/index.html` from scratch. Sections
  removed: old hero, `what-is-sspk`, `how-we-serve`, `how-to-join`, `donation-impact`,
  `voices`, `comparison`, `faq`, `takeaways`, old `trust-b`, old shared block.
- **New section order inside `<main>`:** hero → Trust A block → Trust B block →
  Explore (the existing 8-card grid: About, Trustees, Gallery, Events, Discourse,
  Seva, Contact + Support Us). Explore kept by default per the approved design;
  droppable on request.
- **Bank data is static HTML** — account numbers are public by design on this page.
  No API, no obfuscation.
- **QR images:** `assets/bank/trust-a-qr.png`, `assets/bank/trust-b-qr.png`.
  User supplies PNGs, or UPI IDs which we render to PNG with `npx qrcode`
  (no `package.json` dependency added).
- **Layout:** each trust block = identity row (logo + name + tagline) · specs table ·
  bank card (fields + QR + "give online" link). Two components styled in
  `css/theme.css` using existing tokens and the system font stack.
- **i18n:** every new string gets `data-i18n` keys in all 6 locales; English values
  written by the agent plus translations for `ta/hi/te/kn/ml` (same practice as the
  previous pass). Proper nouns, account numbers, IFSC codes stay as-is in all locales.

## Content

### Trust A (block 2)

- Identity: official name, logo from `assets/brand/`, existing mission/tagline copy.
- Specs table: registration number/date **if the user provides them** (repo has none
  today); Board of Trustees names (from `pages/trustees.html`); office address and
  contact (from `pages/contact.html`).
- Bank card: account holder · account number · IFSC · bank + branch · QR ·
  "Give online" → `/seva`.

### Trust B (block 3)

- Identity: name, logo from `assets/2nd-trust/mahaperiyava logo.jpeg`, tagline
  (existing i18n keys `home.trustB.*`).
- Specs table: registration `R/Pallavaram/Book-4/209/2026`, date `09/10/2026`,
  settlor (Shri Dr. K. Chandrasekaran, 1st Managing Trustee for life), 5 trustees,
  5 objectives (headings + texts already i18n'd), office address, corpus
  (`trustDeed.*` keys reused where they match).
- Bank card: same fields as Trust A with Trust B's own details/QR.

### Data intake (user-supplied, gate for step 1)

Trust A: account holder, account number, IFSC, bank + branch, optional registration
no/date, QR image or UPI ID. Trust B: account holder, account number, IFSC,
bank + branch, QR image or UPI ID.

## Constraints (must-preserve)

- Raw-string test constraints (banned words in `responsive`, `seva-sticky`,
  `dashboard-encoding`, `delink` tests) untouched.
- Runtime hooks in `js/main.js` (`#navToggle`, `#navLinks`, `#langSwitcher`,
  `data-i18n` application, touch detection).
- `data-i18n` pattern only — no hardcoded English in wired elements; 6-locale key
  parity after every change.
- Nav, footer, and clean-URL rewrites unchanged; all other pages byte-identical.
- No code comments, no new dependencies, no build step, no new fonts.

## Plan of record (files)

| File | Change |
|---|---|
| `pages/index.html` | Full rebuild (sections above) |
| `css/theme.css` | Spec-table + bank-card component styles (existing tokens) |
| `i18n/{en,ta,hi,te,kn,ml}.json` | New keys for hero, trust A specs, bank labels |
| `assets/bank/trust-a-qr.png`, `trust-b-qr.png` | New QR images (user data) |
| `tests/umbrella.test.js` | Rewrite: old sections absent, new blocks/specs/bank/QR/order present |
| `api/*`, `vercel.json`, other pages | **No changes** |

## Testing strategy

- `tests/umbrella.test.js`: removed section ids absent from index; hero/Trust A/
  Trust B/Explore present in order within `<main>`; both bank cards contain account
  number + IFSC values; both QR `img` tags point at `/assets/bank/`; new i18n keys
  exist and are non-empty in all 6 locales.
- `npm test` → 21 files, all green.
- Real-browser pass (agent-browser) at desktop and 390px: section order, QR images
  load (`naturalWidth > 0`), i18n switch shows no missing-key warnings, screenshots.

## Notes

- **Data intake is the gate for implementation step 1** — the rebuild cannot be
  completed without the bank details/QR from the user.
- Design/plan documents are not committed until the user asks (project policy).
- Preview deploy follows the established flow (`vercel deploy --yes`, no `--prod`);
  production stays on `main` (old site) until the user approves a merge.
