# Homepage Umbrella Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `pages/index.html` as a pure two-trust umbrella page (hero â†’ Trust A â†’ Trust B â†’ Explore) with per-trust specs tables and bank details (account number, IFSC, bank/branch, QR).

**Architecture:** Static HTML rebuild only â€” no routes, APIs, or JS changes. All new copy is `data-i18n`-wired across the existing 6 locales; bank values are i18n keys with identical values in every locale (same precedent as `trustDeed.registrationNumber`). Two new CSS components (`spec-table`, `bank-card`) in `theme.css` using existing tokens. QR images live in `assets/bank/`.

**Tech Stack:** Plain HTML/CSS/JS, Vitest + jsdom, i18n JSON (en/ta/hi/te/kn/ml), Vercel static hosting, `npx qrcode` for QR generation (no package.json change).

**Spec:** `docs/superpowers/specs/2026-12-14-homepage-umbrella-rebuild-design.md`

## Global Constraints

- No commits, pushes, or deploys unless the user asks (project policy) â€” commit steps are deferred to a final user-confirmed step.
- Raw-string banned words in `tests/responsive.test.js`, `seva-sticky`, `dashboard-encoding`, `delink` must not be introduced anywhere.
- `js/main.js` runtime hooks untouched: `#navToggle`, `#navLinks`, `#langSwitcher`, `data-i18n` application, `isTouchDevice ? 6 : 15`.
- Every new user-visible string carries `data-i18n`; 6-locale key parity after every i18n change; no code comments; no new dependencies; no build step; no new fonts (system stack only).
- `api/*`, `vercel.json`, all pages except `pages/index.html` remain byte-identical.
- Bank values are **PENDING placeholders** until the user supplies real data; placeholders must contain the literal token `PENDING` so the swap is forced and testable.
- QR placeholders encode a `PENDING â€¦` message; regenerated from real UPI IDs at data intake.

## Review Focus

1. **Removed legacy sections must not survive the rebuild** â€” `what-is-sspk`, `how-we-serve`, `how-to-join`, `donation-impact`, `voices`, `comparison`, `faq`, `takeaways` absent from index. Pinned by the absence assertions in Task 1.
2. **Every `data-i18n` attribute in the new index must resolve** â€” a missing key renders raw English/blank at runtime. Pinned by the scan test (all attrs exist + non-empty in `en.json`) in Task 1.
3. **New keys must exist and be non-empty in all 6 locales** â€” partial locale updates cause mixed-language pages. Pinned by the parity test in Task 1.
4. **QR images must exist at the exact asserted paths** â€” broken images on the public page. Pinned by `fs.existsSync` assertions in Task 1.
5. **Bank values must be unmistakably fake until real data arrives** â€” accidental publish of plausible-looking fake account numbers. Pinned by assertions that every bank value contains `PENDING` in Task 1; the data-swap task (Task 9) removes those assertions deliberately.

---

### Task 1: Rewrite `tests/umbrella.test.js` (RED)

**Files:**
- Modify: `tests/umbrella.test.js` (full rewrite of assertions; keep `read()` helper + file-exists pattern)

**Interfaces:**
- Consumes: none (writes the contract Tasks 2â€“4 must satisfy)
- Produces: test names below; helpers `read(path)` returning UTF-8 string (already exists)

- [x] **Step 1: Replace the test bodies with these assertions**

```js
// suite 1 â€” legacy sections gone
read('pages/index.html') does not contain:
  id="what-is-sspk" | id="how-we-serve" | id="how-to-join" | id="donation-impact"
  id="voices" | id="comparison" | id="faq" | id="takeaways"

// suite 2 â€” new structure & order inside <main>
contains: id="hero" (or <section class="hero">), id="trust-a", id="trust-b", id="explore"
mainOpen < trustA < trustB < explore < mainClose (index-of ordering)

// suite 3 â€” bank cards
contains data-i18n="bank.trustA.holder" | "bank.trustA.number" | "bank.trustA.ifsc" | "bank.trustA.bankBranch"
contains data-i18n="bank.trustB.holder" | "bank.trustB.number" | "bank.trustB.ifsc" | "bank.trustB.bankBranch"
contains data-i18n="bank.accountNumber" (shared label), "bank.ifsc", "bank.giveOnline", "bank.scanToPay"
contains href="/seva" give-online links in both trust blocks (assert count >= 2)

// suite 4 â€” QR
contains src="/assets/bank/trust-a-qr.png" and src="/assets/bank/trust-b-qr.png"
fs.existsSync('assets/bank/trust-a-qr.png') && fs.existsSync('assets/bank/trust-b-qr.png')

// suite 5 â€” i18n resolution (scan)
every data-i18n="X" in pages/index.html â†’ en.json has path X with non-empty string

// suite 6 â€” key parity for new key groups
for key in [home.umbrella.eyebrow, home.umbrella.tagline, home.trustA.name,
            home.trustA.tagline, home.trustA.regLabel, home.trustA.regValue,
            home.trustA.dateLabel, home.trustA.dateValue, home.trustA.trusteesLabel,
            home.trustA.trusteesValue, home.trustA.officeLabel, home.trustA.officeValue,
            home.trustA.contactLabel, home.trustA.contactValue,
            bank.accountHolder, bank.accountNumber, bank.ifsc, bank.bankBranch,
            bank.giveOnline, bank.scanToPay,
            bank.trustA.holder, bank.trustA.number, bank.trustA.ifsc, bank.trustA.bankBranch,
            bank.trustB.holder, bank.trustB.number, bank.trustB.ifsc, bank.trustB.bankBranch]:
  non-empty in en + same key present non-empty in ta,hi,te,kn,ml

// suite 7 â€” PENDING guard
bank.trustA.{holder,number,ifsc,bankBranch} and bank.trustB.{holder,number,ifsc,bankBranch}
  values (from en.json) all contain 'PENDING'

// suite 8 â€” carried over from current file (keep as-is)
Trust B identity/tagline/objectives/contact/images/trust-deed links present
assets/2nd-trust/ five files exist; footer.trustNames + footer.trustDeedLink present
```

- [x] **Step 2: Run suite to verify RED**

Run: `npm test`
Expected: FAIL â€” new structure/key/QR assertions fail (index not yet rebuilt, keys missing, QR files absent); other 20 files still pass.

### Task 2: Add i18n keys to all 6 locales

**Files:**
- Modify: `i18n/en.json`, `i18n/ta.json`, `i18n/hi.json`, `i18n/te.json`, `i18n/kn.json`, `i18n/ml.json`

**Interfaces:**
- Produces: exact key paths listed in Task 1 suite 6 (values: English authored + agent translations for the 5 non-English locales; bank values identical everywhere and containing `PENDING`)

- [x] **Step 1: Add keys with English values in `en.json`**

Values (English): eyebrow `One Umbrella Â· Two Trusts`; tagline `Two charitable trusts, one shared commitment to Dharma, seva, and community welfare.`; `home.trustA.name` = `Sri Sai Dharma Samrakshana Prema Kuteeram`; `home.trustA.tagline` = reuse the current index hero mission sentence; spec labels `Registration No.` / `Registered on` / `Board of Trustees` / `Office` / `Contact`; spec values: regValue/dateValue = `PENDING â€” registration details to be provided`, trusteesValue = comma-joined names copied verbatim from `pages/trustees.html`, officeValue/contactValue = copied verbatim from `pages/contact.html`; bank labels `Account Holder` / `Account Number` / `IFSC` / `Bank & Branch` / `Give Online` / `Scan to Pay`; bank values = `PENDING â€” account holder to be provided`, `PENDING-ACCOUNT-NUMBER`, `PENDING-IFSC`, `PENDING â€” bank & branch to be provided` (both trusts, identical text).

- [x] **Step 2: Add the same keys with translations in ta/hi/te/kn/ml**

Translate all labels, eyebrow, tagline, and spec values except: proper names, `PENDINGâ€¦` strings (kept verbatim in every locale).

- [x] **Step 3: Run parity check**

Run: `node -e` flat-key comparison of all 6 locales (same snippet used in the previous session)
Expected: 0 missing, 0 extra.

### Task 3: Generate placeholder QR images

**Files:**
- Create: `assets/bank/trust-a-qr.png`, `assets/bank/trust-b-qr.png`

**Interfaces:**
- Consumes: none
- Produces: two PNGs at the exact paths Task 1 asserts

- [x] **Step 1: Create `assets/bank/` and generate both QRs**

Run: `npx -y qrcode -o "assets/bank/trust-a-qr.png" "PENDING Trust A UPI ID - replace before go-live"` (same for trust-b with `Trust B`)
Expected: two PNG files exist.

- [x] **Step 2: Verify existence**

Run: `Test-Path assets/bank/trust-a-qr.png` + trust-b â†’ both `True`.

### Task 4: Rebuild `pages/index.html` (GREEN)

**Files:**
- Modify: `pages/index.html` (full body rewrite inside `<main>`; `<head>`, nav, footer, scripts untouched)

**Interfaces:**
- Consumes: i18n keys from Task 2; QR paths from Task 3; existing keys `home.trustB.*`, `trustDeed.*`, `home.shared.*`, `footer.*`
- Produces: markup matching Task 1 suites 1â€“5

- [x] **Step 1: Remove all legacy sections** inside `<main>` (hero, what-is-sspk, how-we-serve, how-to-join, donation-impact, voices, comparison, faq, takeaways, old trust-b, old shared).
- [x] **Step 2: Build `hero`** â€” eyebrow + h1 with both trust names + tagline, both logos (`/assets/brand/â€¦` Trust A, `/assets/2nd-trust/mahaperiyava logo.jpeg` Trust B), all `data-i18n`-wired.
- [x] **Step 3: Build `trust-a` block** â€” identity row; `<dl>`-style spec table (5 rows, `data-i18n` on labels+values); bank card (4 fields + QR `<img>` + Give Online `/seva` link).
- [x] **Step 4: Build `trust-b` block** â€” same skeleton; specs reuse `trustDeed.*` + `home.trustB.*` values (registration, date, settlorâ†’trustee1, trustees list, objectives summary, office, contact); its own bank card + QR + `/seva` link.
- [x] **Step 5: Rebuild `explore` section** â€” the existing 8-card grid markup with `home.shared.*` keys (copy from git history of the current file before deletion: `git show HEAD:pages/index.html`).
- [x] **Step 6: Run umbrella suite**

Run: `npx vitest run tests/umbrella.test.js`
Expected: PASS (all suites 1â€“8).

### Task 5: CSS â€” spec-table + bank-card

**Files:**
- Modify: `css/theme.css` (append near existing section/card components)

**Interfaces:**
- Produces: `.spec-table`, `.bank-card` (+ responsive stacking â‰¤768px) using existing tokens only

- [x] **Step 1: Add component styles** â€” spec-table: two-column label/value rows, subtle borders, token colors; bank-card: `section`-level card, fields list left, QR right (max ~160px), stacks vertically â‰¤768px; both inherit system font stack.
- [x] **Step 2: Visual check deferred to Task 7** (no CSS unit tests exist; suite must stay green)

Run: `npm test` â†’ Expected: 21 files pass.

### Task 6: Full suite green

- [x] **Step 1: Run `npm test`**
Expected: 21 files / all tests pass (fix any fallout in index-only assertions; do not touch banned-string tests).
- [x] **Step 2: Confirm untouched surfaces**

Run: `git status --short` â€” only `pages/index.html`, `css/theme.css`, `i18n/*.json` (6), `tests/umbrella.test.js`, `assets/bank/*`, plus the spec/plan docs show as modified/new.

### Task 7: Real-browser verification

- [x] **Step 1:** Serve repo root (`python -m http.server 8099`), open with agent-browser at 1280px: hero + both blocks + explore render; QR images `naturalWidth > 0`; section order matches; screenshot.
- [x] **Step 2:** Repeat at 390Ã—844: nav toggle works, bank cards stack, no horizontal overflow; screenshot.
- [x] **Step 3:** Switch language to `ta`: zero missing-key warnings in console, labels translated, `PENDING` values unchanged; screenshot.
- [x] **Step 4:** Close browser, kill server.

### Task 8: Memory + report (no commit unless asked)

- [x] **Step 1:** Update `.ai/STATE.md` + `.ai/HANDOVER.md` + SDD ledger with rebuild status.
- [x] **Step 2:** Report results; ask the user whether to commit/push/preview-deploy (project policy).

### Task 9: Data intake swap (BLOCKED on user)

**Files:**
- Modify: `i18n/*.json` (6), `assets/bank/*.png`, `tests/umbrella.test.js` (suite 7), regenerate QRs from real UPI IDs

- [ ] **Step 1:** Replace every `PENDINGâ€¦` value with user-supplied account holder/number/IFSC/bank+branch (identical across locales) and Trust A registration details if provided.
- [ ] **Step 2:** Regenerate both QRs from user's UPI IDs (or drop in supplied PNGs).
- [ ] **Step 3:** Update suite 7 to pin the real values (or drop the PENDING guard), rerun `npm test`, browser re-check QR.
