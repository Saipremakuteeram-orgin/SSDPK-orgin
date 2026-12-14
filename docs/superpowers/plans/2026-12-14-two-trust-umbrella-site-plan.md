# Two-Trust Umbrella Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Rework the SSDPK site (branch `redesign/website-2026-12-14`) into a one-site umbrella presenting both trusts, per the approved design spec.

**Architecture:** Refresh-in-place approach: consolidate CSS tokens, restructure the homepage into a two-trust landing, add a Trust B legal page and assets, update i18n keys and footer.

**Tech Stack:** Plain HTML/CSS/JS (no build), Vitest (jsdom) tests, vercel.json rewrites.

**Spec:** docs/superpowers/specs/2026-12-14-two-trust-umbrella-site-design.md

## Global Constraints

- Work only on branch `redesign/website-2026-12-14`; do not touch `main` or `backup/main-2026-12-14`.
- No commits unless the user explicitly asks (project policy).
- No comments in code unless asked.
- Preserve all runtime contracts (nav IDs/classes/attributes listed in the spec Constraints).
- Preserve all raw-string literals required by tests (listed in spec Constraints and repeated in Task 1).
- i18n: any new visible string must get a key added to all six locale files (en, ta, hi, te, kn, ml) with user-provided translations.
- delink test: no banned domains (sathyasai.org, ssbpt.org, wikipedia.org/wiki/sathya_sai_baba) in pages, i18n JSON, meta/llms.txt.
- Frontend changes require real-browser verification after implementation.

## Review Focus

1. Raw-string tests (responsive, seva-sticky, dashboard-encoding, delink) — the plan's tasks must not remove any required literal; verified by `npm test`.
2. Runtime JS hooks (nav IDs/classes/attributes, main.js touch literals) — verified by existing tests (`tests/main.test.js`, etc.).
3. New Trust B strings visible without JS errors — `tests/umbrella.test.js` asserts presence.
4. Mobile nav slide-in behavior — existing responsive test literal + manual browser check.
5. vercel.json clean URLs for the new `/trust-deed` page.

---

### Task 1: Consolidate CSS tokens and switch to system font stack

**Files:**
- Modify: `css/critical.css`, `css/theme.css`

**Interfaces:**
- Consumes: existing test-required CSS literals (see Global Constraints and spec Constraints).
- Produces: unified token set in both files; font tokens set to a system font stack; divine palette values retained.

- [x] **Step 1: Remove the `@font-face 'ComicSansMS3'` block from `css/theme.css`.**
- [x] **Step 2: Set the font token values in `css/theme.css` `:root` to a system font stack** (e.g. `--font-display: system-ui, "Segoe UI", Arial, sans-serif;` and equivalent for `--font-body` / `--font-heading`), and update the `--font-sacred` / `--font-devotion` definitions in `css/critical.css` to the same system stack (or alias them to the same values).
- [x] **Step 3: Unify the duplicate `:root` token blocks.** Keep the divine palette values (`--divine-gold`, `--divine-saffron`, `--divine-maroon`, `--divine-ivory`, `--accent`, `--fg`, `--muted`, `--surface`, `--border`) in one canonical place and make the other file consume them (or duplicate the same values, but identical).
- [x] **Step 4: Preserve required raw CSS literals** (in `css/theme.css`: `repeat(auto-fit,minmax(88px,1fr))`, `safe-area-inset-bottom`, `@media (hover: none) and (pointer: coarse)`, `.tilt-card {`, `transform: none !important`, `min-height: 48px`, `align-items: center`; in `css/critical.css`: `@media(max-width:768px)`, `@media(max-width:480px)`).
- [x] **Step 5: Run `npx vitest run tests/responsive.test.js`; expect PASS.**

### Task 2: Homepage umbrella restructure (`pages/index.html`)

**Files:**
- Modify: `pages/index.html`

**Interfaces:**
- Consumes: existing index shell (viewport meta, container string, hero with `.hero-content` and no tilt).
- Produces: index.html containing a Trust B section with: the official name `Sri Maha Periyava Dharma Samrakshana Prema Kuteeram Trust`; the tagline "To uphold, protect and practice Dharma as a way of life through daily prayer, discipline, spiritual learning, service, compassion and community welfare."; 5 objective card headings: "Vedic learning & pathashalas", "Temples, pujas & sacred observances", "Welfare & seva", "Gosamrakshana & cow welfare", "Heritage & dissemination"; trustee names (Shri Dr. K. Chandrasekaran; S.Govindaraj; K.P. Hariharan; R.Niranjan; Smt H.Nithya); contact (srisaipremakuteeram@gmail.com; Dr. K. Chandharasekar, 99947 66383); image references to `assets/2nd-trust/`; links to `/trust-deed`, `/privacy`, `/terms`.

- [x] **Step 1: Keep the page shell (viewport meta, container, nav, footer markup) untouched.**
- [x] **Step 2: After the Trust A block, add a "Trust B" section** with the identity, tagline, 5 objective cards (headings as above), trustees, contact, and images from `assets/2nd-trust/`.
- [x] **Step 3: Add links to `/trust-deed`, `/privacy`, `/terms` (clean URLs).**
- [x] **Step 4: Add data-i18n keys for the new visible strings, using these key paths** (defined in Task 5): `home.trustB.name`, `home.trustB.tagline`, `home.trustB.objective1`..`objective5`, `home.trustB.trustee1`..`trustee5`, `home.trustB.contactEmail`, `home.trustB.contactPhone`, plus `footer.trustNames`, `footer.trustDeedLink`.
- [x] **Step 5: Add regression assertions in `tests/umbrella.test.js`** for: presence of the trust B name, the 5 objective headings, the contact email, the image paths, and the trust deed link.

### Task 3: Trust deed page

**Files:**
- Create: `pages/trust-deed.html`
- Modify: `vercel.json`

**Interfaces:**
- Consumes: vercel.json rewrite pattern for clean + `.html` page paths.
- Produces: `pages/trust-deed.html` with deed facts; vercel.json rewrites for `/trust-deed` and `/trust-deed.html`.

- [x] **Step 1: Create `pages/trust-deed.html`** containing: registration number `R/Pallavaram/Book-4/209/2026`; date `09/10/2026`; office address (Flat No 102, 1st Floor, Livedge Life Apartment, No.4/3, Kamala Street, Nehru Nagar, Chromepet, Chennai - 600 044); trustees (Shri Dr. K. Chandrasekaran; S.Govindaraj; K.P. Hariharan; R.Niranjan; Smt H.Nithya); corpus `Rs.1,000 only`; indemnity clause; dissolution clause; contact (srisaipremakuteeram@gmail.com; Dr. K. Chandharasekar, 99947 66383). Keep viewport meta and container.
- [x] **Step 2: Add rewrites in `vercel.json`**: `{ "source": "/trust-deed", "destination": "/pages/trust-deed" }` and `{ "source": "/trust-deed.html", "destination": "/pages/trust-deed" }`.
- [x] **Step 3: Add regression assertions in `tests/umbrella.test.js`** for the registration number, date, address, and the vercel.json rewrite strings.

### Task 4: Asset placement

**Files:**
- Create: `assets/2nd-trust/` (5 files)

**Interfaces:**
- Consumes: `2nd trust\trust logo\mahaperiyava logo.jpeg`, `2nd trust\image to be added\{1.jpeg,2.jpeg,aadhisankar_!.jpeg,aadhisankar_2.jpeg}`
- Produces: `assets/2nd-trust/mahaperiyava logo.jpeg`, `assets/2nd-trust/1.jpeg`, `assets/2nd-trust/2.jpeg`, `assets/2nd-trust/aadhisankar_!.jpeg`, `assets/2nd-trust/aadhisankar_2.jpeg`

- [x] **Step 1: Copy the five files into `assets/2nd-trust/`** (keep the original names).
- [x] **Step 2: Add assertions in `tests/umbrella.test.js`** that the five files exist under `assets/2nd-trust/`.

### Task 5: i18n keys

**Files:**
- Modify: `i18n/en.json`, `i18n/ta.json`, `i18n/hi.json`, `i18n/te.json`, `i18n/kn.json`, `i18n/ml.json`

**Interfaces:**
- Consumes: every new visible string on `pages/index.html` and `pages/trust-deed.html`.
- Produces: same key tree in all six files; English values now (translations to be supplied by the user).

- [x] **Step 1: Add keys for every new visible string, using the key paths from Task 2 Step 4** (e.g., `home.trustB.name`, `home.trustB.tagline`, `home.trustB.objective1`..`objective5`, `home.trustB.trustee1`..`trustee5`, `home.trustB.contactEmail`, `home.trustB.contactPhone`, `trustDeed.registrationNumber`, `trustDeed.registrationDate`, `trustDeed.officeAddress`, `trustDeed.corpus`, `trustDeed.indemnity`, `trustDeed.dissolution`, `footer.trustNames`, `footer.trustDeedLink`). Use the same key paths in all six files.
- [x] **Step 2: Add assertions in `tests/umbrella.test.js`** that each of the six files contains each new key path.

### Task 6: Footer/nav updates

**Files:**
- Modify: all `pages/*.html` (footer blocks)

**Interfaces:**
- Consumes: existing footer markup.
- Produces: footers show both trust names and contain a link to `/trust-deed`.

- [x] **Step 1: In each `pages/*.html` footer,** replace the single-trust copyright line with both trust names, and add a footer link "Trust Deed" pointing to the clean URL `/trust-deed`.
- [x] **Step 2: Add regression assertions in `tests/umbrella.test.js`** that each page's footer contains both trust names and the trust deed link.

### Task 7: Full verification

**Files:**
- Test: `tests/umbrella.test.js` (new), existing tests

- [x] **Step 1: Create `tests/umbrella.test.js`** with the regression assertions from Tasks 2-6.
- [x] **Step 2: Run `npm test`; expect all 20 original files / 224 tests plus the new umbrella tests to pass.**
- [x] **Step 3: Manual browser check** (mandatory for frontend work): homepage shows both trust blocks, trust deed page reachable at `/trust-deed`, nav mobile toggle still works, i18n switcher still works.
