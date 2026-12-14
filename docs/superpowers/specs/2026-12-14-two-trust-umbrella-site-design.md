# Design: Two-Trust Umbrella Site Redesign

Date: 2026-12-14
Status: Approved (design), pending implementation plan

## Problem

The website currently presents a single trust (SSDPK). The user wants an interface
representing both trusts:

1. Sri Sai Dharma Samrakshana Prema Kuteeram (the existing site, all current
   pages/content).
2. Sri Maha Periyava Dharma Samrakshana Prema Kuteeram Trust (new). Identity,
   trustees and legal facts come from its Trust Deed, OCR-extracted from
   `2nd trust\trust pdf\Sri Maha Periyava Dharma Samrakshana Prema Kuteeram
   TRUST Deed.pdf` (22 scanned pages). Media assets come from `2nd trust\`
   (logo, `1.jpeg`, `2.jpeg`, two `aadhisankar` images).

Both trusts must show: identity & mission, gurus & trustees, activities & media,
donations & contact, legal & policies.

## Goals

- One combined umbrella site: no trust switcher, no separate sub-sites.
  Single homepage with parallel trust sections, then shared pages below.
- Preserve all existing behavior and runtime contracts (nav, auth, donate
  gating, i18n, lightbox, tilt, scroll/ripple/counters, mobile menu).
- All existing tests keep passing (including the raw-string ones).
- Fixed public URLs (robots.txt, feed.xml, logo.jpg, favicon-32.png, …) unchanged.

## Non-goals

- No backend/API changes for this redesign.
- No new payment gateway for Trust B (contact details only; donations via
  existing contact).
- No per-page internal restructuring; only the shared shell, the homepage,
  Trust B content/assets, the new Trust B legal page, CSS token consolidation
  and i18n keys change.

## Decisions

1. **Approach: refresh in place (Approach 1).** Keep all 14 page files and the
   clean-URL rewrites; change the shared shell (nav/footer CSS, theme tokens),
   the homepage structure, add the Trust B block, add Trust B assets, add the
   Trust B legal page, and add i18n keys.
2. **Typography: system font stack.** Remove the `ComicSansMS3` `@font-face`
   from `css/theme.css`. Palette: keep the divine palette values.
3. **Token consolidation:** merge the two divergent token blocks
   (`css/critical.css` `:root` uses `--divine-*` names and
   `--font-sacred`/`--font-devotion`; `css/theme.css` `:root` uses generic
   names). Preserve every raw CSS literal required by tests (list in
   Constraints).
4. **Homepage structure:** hero (existing, `.hero-content` without tilt) →
   Trust A block (existing index content for "What Is SSPK", impact stats,
   support/donate) → Trust B block (new) → shared sections (About, Trustees,
   Gallery, Events, Discourse, Seva, Contact) + legal links (privacy, terms).
5. **Trust B objectives:** displayed as 5 summary cards (see Content below).
6. **Trust B assets:** placed in a new `assets/2nd-trust/` folder
   (`mahaperiyava logo.jpeg`, `1.jpeg`, `2.jpeg`, `aadhisankar_!.jpeg`,
   `aadhisankar_2.jpeg`).
7. **Trust B legal:** dedicated page `pages/trust-deed.html`, clean URL
   `/trust-deed` (+ `/trust-deed.html` rewrite), linked from the homepage
   Trust B block and the footer.
8. **i18n:** new strings added to all six locale files
   (`i18n/en.json`, `ta`, `hi`, `te`, `kn`, `ml`) with translations provided
   by the user.
9. **Footer/nav:** updated to show both trust names and link to the trust deed
   page; nav link set otherwise unchanged.

## Content: Trust B (from the deed, OCR-extracted and confirmed)

- **Name:** Sri Maha Periyava Dharma Samrakshana Prema Kuteeram Trust
- **Tagline:** "To uphold, protect and practice Dharma as a way of life through
  daily prayer, discipline, spiritual learning, service, compassion and
  community welfare."
- **Objectives (5 summary cards):**
  1. Vedic learning & pathashalas — preserve/nurture Vedic learning, pathashalas,
     students, scholars, teachers.
  2. Temples, pujas & sacred observances — yagnas, homams, poojas, bhajans,
     parayanams, satsangs, aradhana mahotsavams, jayanti; temple support:
     puja materials, lamps, oil, naivedyam, maintenance, priest support.
  3. Welfare & seva — annadanam, prasadam, Narayana food, seva, summer
     grocery, buttermilk/drinking water; elderly, old age homes,
     underprivileged, emergency assistance.
  4. Gosamrakshana & cow welfare — goshalas, cattle care, indigenous breeds,
     eco-friendly cow products (manure, bio-fertilizers, biogas, Panchagavya).
  5. Heritage & dissemination — preserve Hindu Dharma/sampradaya/culture/heritage;
     create/publish spiritual content (books, booklets, japa notebooks, audio,
     video); Thiruppavai/Thiruvempavai traditions, Prabandham; explain
     greatness via discourses/media.
- **Trustees:** Settlor Shri Dr. K. Chandrasekaran (1st Managing Trustee, for
  life); plus S.Govindaraj, K.P. Hariharan, R.Niranjan, Smt H.Nithya.
- **Contact:** srisaipremakuteeram@gmail.com · Dr. K. Chandharasekar, 99947
  66383.
- **Office:** Flat No 102, 1st Floor, Livedge Life Apartment, No.4/3, Kamala
  Street, Nehru Nagar, Chromepet, Chennai - 600 044.
- **Legal:** irrevocable trust; registration R/Pallavaram/Book-4/209/2026
  (09/10/2026); corpus = Rs.1,000 only; indemnity clause; dissolution
  (liabilities first, then to similar trusts with prior Commissioner approval).

## Constraints (must-preserve)

- `tests/responsive.test.js` requires (in `css/theme.css`): the literal
  `repeat(auto-fit,minmax(88px,1fr))`; in `pages/index.html`, `pages/seva.html`,
  `pages/events.html`, `pages/privacy.html`: `name="viewport"` and the string
  `container`; in `css/theme.css`: `safe-area-inset-bottom`, the literal
  `@media (hover: none) and (pointer: coarse)`, `.tilt-card {`, and
  `transform: none !important`; also `min-height: 48px` and `align-items: center`;
  in `css/critical.css`: `@media(max-width:768px)` and
  `@media(max-width:480px)`.
- `tests/seva-sticky.test.js` requires `seva-sticky-bar` + `Contribute` in
  `pages/seva.html`, and `.seva-sticky-bar` + `safe-area-inset-bottom` in
  `css/theme.css`.
- `tests/dashboard-encoding.test.js` requires in `pages/dashboard.html`: the
  title `Sathya Sai Trust — Dashboard`, `<div id="sevaPayCount"`, the
  ellipsis strings in "Checking…" and "Loading your contribution history…",
  and the key icon string for "Change Password".
- `tests/delink.test.js` forbids `sathyasai.org`, `sssbpt.org`, and the
  Wikipedia link to Sri Sathya Sai Baba in all `pages/*.html`, `i18n/*.json`
  and `meta/llms.txt`.
- `js/main.js` runtime hooks that must be preserved (IDs and classes):
  `#navToggle`, `#navLinks`, `#langSwitcher`, `#lightbox*`, `#donateBtn`,
  `#sspk-donate-modal`; classes `.nav-links`, `.nav-brand`, `.nav-logo-img`,
  `.donate-btn`, `.nav-login-btn`, `.nav-signup-btn`, `.nav-logout-btn`,
  `.hero-content`, `.btn-primary`, `.card`, `.event-card`, `.gallery-item`,
  `.tree-root`, `.tree-child-node`; attributes `data-i18n`, `data-tilt`,
  `data-animate`, `data-donate`, `data-lightbox`, `data-count`, `data-src`,
  `data-parallax`, `.magnetic-btn`, `.ripple`.
- `js/main.js` must keep the touch-device detection literals:
  `isTouchDevice`, `ontouchstart`, `if (isTouchDevice) return;`, and
  `isTouchDevice ? 6 : 15`.
- Mobile nav: keep the `!important` slide-in behavior and `--nav-height: 64px`.
- `vercel.json`: fixed public URL rewrites must remain
  (`/robots.txt`, `/feed.xml`, `/site.webmanifest`, `/llms.txt`, `/logo.jpg`,
  `/logo.avif`, `/logo.webp`, `/favicon.ico`, `/favicon-16.png`,
  `/favicon-32.png`, `/apple-touch-icon.png`, `/share-image.jpg`). Add clean
  + `.html` rewrites for the new `/trust-deed` page.
- i18n: the six locale files share the same key tree; new keys must be added
  to all six.

## Plan of record (files / sections)

- `pages/index.html` — restructure: keep shell; hero; Trust A block (existing
  index content); new Trust B block (identity, tagline, 5 objective cards,
  trustees, contact, images from `assets/2nd-trust/`); shared sections
  (About, Trustees, Gallery, Events, Discourse, Seva, Contact) and legal
  links (privacy, terms, trust deed).
- New file `pages/trust-deed.html` — Trust B legal page (registration no.,
  date, irrevocable, office, trustees, corpus, indemnity, dissolution,
  contact). Add rewrites `/trust-deed` and `/trust-deed.html` in
  `vercel.json`.
- `css/critical.css`, `css/theme.css` — consolidate token blocks; remove
  the Comic Sans `@font-face`; keep all required literals above; keep
  divine palette values.
- `assets/2nd-trust/` — copy logo and the four images from
  `2nd trust\` (do not move the originals out of that folder; the copy is
  what the site serves).
- i18n: add keys for new visible strings in all six locale files.
- Footer/nav: update to show both trust names and link to `/trust-deed`.

## Testing strategy

- Run `npm test`; all existing tests must pass (raw-string ones included).
- Manual browser check (mandatory for frontend work): homepage umbrella
  renders both trust blocks, trust deed page reachable via `/trust-deed`,
  nav toggle still works on mobile, i18n switcher still works.

## Notes

- Trustee names from OCR may contain misreads; the user confirmed the
  extraction, so the listed names are taken as correct.
- i18n translations for the new keys are user-provided (all six locales).
