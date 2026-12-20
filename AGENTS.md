<!-- PROJECTMEMORY:START -->
# Project Policy — SSDPK-orgin

This repository is managed with **ProjectMemory**. Before doing any work, read
`.ai/STATE.md` (current state) and `.ai/HANDOVER.md` (session-to-session notes).
After making changes, update both files so the next session starts with accurate context.

## Project identity

- **Name:** Sri Sai Dharma Samrakshana Prema Kuteeram (SSDPK) website
- **Type:** Public charitable trust site — static HTML/CSS/JS frontend, Vercel
  serverless API, Supabase backend, Razorpay payments, Telegram bot.
- **Ownership / license:** All source, design, content and assets are the sole
  intellectual property of the Trust. All rights reserved (© 2026).
- **Remote:** `https://github.com/Saipremakuteeram-orgin/SSDPK-orgin.git`

## Operating rules

1. **Read first:** `.ai/STATE.md` and `.ai/HANDOVER.md` before touching anything.
2. **Update memory last:** whenever code, structure, or decisions change, record
   the new facts in `STATE.md` and the session continuity in `HANDOVER.md`.
3. **Approvals:** follow balanced approvals. Never deploy, publish, or upload
   anything without explicit user permission.
4. **No commits unless asked:** do not commit, amend, push, or open PRs unless
   the user explicitly requests it.
5. **Secrets:** never read, print, log, or commit `.env` or credentials
   (`*.key`, `*.pem`, client secrets). Use `.env.example` as the reference.
6. **Confidential sources:** most `api/*` server files, `*.sql` (except
   `db/supabase_donations.sql`), `quote/`, internal docs and `.superpowers/`
   are intentionally gitignored. Do not expose or publish them.
7. **Code style:** no comments unless the user asks. Follow existing patterns;
   do not assume a library is present — check `package.json` first.
8. **Tests:** run `npm test` (Vitest) for any code change. Current baseline:
   34 files / 400 tests passing. A single timeout in `donors-api.test.js` under
   full-suite load is a flake; re-run that file alone before treating it as a regression.
9. **Graph-first:** `graphify-out/graph.json` exists. For codebase questions run
   `graphify query "..."`, `graphify path "A" "B"`, or `graphify explain "..."`
   before broad grep. After code changes run `graphify update .`.
10. **Frontend tasks:** load the mandatory global frontend skills
    (`design-taste-frontend`, `browser-use`, plus task-specific ones) before
    writing UI code, and verify in a real browser after implementation.
11. **Encoding:** edit files as UTF-8 without a BOM and never run a
    re-encode/repair pass over a file unless you have first diffed it against
    `git show HEAD:<path>`. A bulk re-encode previously turned `.gitignore`'s
    box-drawing characters into NUL bytes. Prefer the Edit tool over scripts
    for text changes.
12. **Global `nav` rule:** `css/theme.css` sets `nav { position: fixed }`. Do not
    use a bare `<nav>` for in-page anchor lists; use `<div role="navigation">`.

## Branch and deploy notes

- Active branch: `redesign/website-2026-12-14` (tracks `origin`). `main` holds
  the older site. Push only to the branch the user names.
- Vercel project: `ssdpk-orgin` (project id recorded in `.vercel/project.json`).
  Previews come from `vercel deploy` without `--prod`; the user must ask before
  any production deploy.
- `.vercelignore` keeps `docs/`, `tests/`, `db/`, `bot/`, `.superpowers/`,
  `.ai/` and `AGENTS.md` out of the upload.

## Key references

- `README.md` — overview, pages, stack, deployment notes.
- `STRUCTURE.md` — file-by-file directory breakdown and routing notes.
- `vercel.json` — page/API rewrites and clean URLs (fixed public paths).
- `.ai/STATE.md` — current state snapshot (updated as work happens).
- `.ai/HANDOVER.md` — handover notes for the next agent session.
<!-- PROJECTMEMORY:END -->
