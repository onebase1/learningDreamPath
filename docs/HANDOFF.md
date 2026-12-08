# DreamPath Learning — Session Handoff (`docs/HANDOFF.md`)

**Last Updated:** 2026-12-07  
**Active Local Repo:** `C:\Users\gbase\lms-tutorial - test-live`  
**Git Remote:** `https://github.com/onebase1/learningDreamPath.git` (branch: `master`)  
**Vercel Project:** `dreampath-lms-platform` (`prj_uX53TEVOVF2ddIU6EQ7izhe9Xt6V`) · Production domain: `https://dreampathlearning.com`

---

## Current Project State

| Area | Status | Details |
|---|---|---|
| Local Build (`npm run build`) | **PASSING** | Next.js 14.2.35, Prisma 6.19.3, 0 TS errors, 0 ESLint errors |
| Local Git (`master`) | **Ahead of `origin/master`** | Original 19 July 2025 commits + today's health-check/hardening commit (PII DB dumps scrubbed from unpushed git history while kept safely on local disk under gitignored `backups/` & `supabase-exports/`) |
| Vercel Production (`dreampathlearning.com`) | **Live (old Feb 27, 2025 build)** | Left untouched until Supabase DB is reactivated |
| Vercel Preview | **Verified** | Deployed via CLI to prove cloud build works (`dreampath-lms-platform-5yhlf6zw4-baserabtinternetcs-projects.vercel.app`) |
| Supabase Prod DB (`tiabtsfmbgaibyibxrie`) | **ACTIVE & POPULATED** | New `DreamPath-LMS` (`eu-west-2`, **PG 17.12**, `Agile Care Management` Pro org). All 26 Prisma tables migrated + all **1,976 records** imported (`7` users, `9` categories, `63` courses, `238` chapters, `1,525` questions, `11` subscriptions, `106` userProgress, `17` courseProgress). Verified live via `GET /api/health` → `200 OK`. |
| Legacy Supabase DBs (`wwjtdsbniynpiciqpbng` / `emwcwtaulvnbovodsidn`) | **INACTIVE (Deprecated)** | Superseded by `tiabtsfmbgaibyibxrie`. |
| Credit System Code | **In OneDrive Backup Only** | 13 files preserved in `C:\Users\gbase\OneDrive\I AM Success\dplms` (Task `T-01`) |

---

## Immediate Next Actions Requiring Owner Confirmation

1. **Push `master` to GitHub & Deploy to Vercel Production (`dreampathlearning.com`):** Local `master` is 22 commits ahead of `origin/master` (clean, PII dumps scrubbed, `npm run build` green, Vercel `DATABASE_URL` / `DIRECT_URL` / `NEXT_PUBLIC_APP_URL` already updated to `tiabtsfmbgaibyibxrie`). Ready to push and promote to Production on confirmation.
2. **Post-Deploy Key Rotation (Vercel):** Once Production is updated to the new build (which no longer uses `NEXT_PUBLIC_OPENAI_KEY`), delete `NEXT_PUBLIC_OPENAI_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY` from Vercel and **rotate both API keys**. Add `OPENAI_API_KEY` to local `.env` if testing Whisper locally.

---

## How the Next Agent Should Resume

1. Read [`AGENTS.md`](../AGENTS.md) and [`docs/TASKS.md`](TASKS.md).
2. If the owner approved DB restoration, start with **Task `T-06`** (restore `wwjtdsbniynpiciqpbng`, verify `GET /api/health` returns `200`, check Prisma migrations, run Playwright E2E).
3. For parallel code work (independent of DB), launch agents on Wave 1 tasks in [`docs/TASKS.md`](TASKS.md):
   - **`T-01`** — Port Credit System from `C:\Users\gbase\OneDrive\I AM Success\dplms`
   - **`T-02`** — Stripe Price IDs via env vars + downgrade cancellation + Customer Portal
   - **`T-04`** — Remove dead `next-auth`, legacy AI files, and stray root assets
   - **`T-05`** — Fix medium/low bugs (`analytics-dashboard.tsx`, `finish/route.ts`, `finish/page.tsx`, domain consistency)
   - **`T-07`** — Distributed Upstash Redis rate limiting
4. After Wave 1 & 2 stabilize, execute **Wave 3 (`T-03`)**: Major Next.js 15/16 + React 19 + Prisma 7 + ESLint 9 + Zod 4 upgrade.
