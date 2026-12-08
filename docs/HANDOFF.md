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
| Local Git (`master`) | **Synced with `origin/master`** | All July 2025 + health-check + DB migration commits pushed cleanly (PII DB dumps scrubbed from git history; local backups intact under gitignored `backups/` & `supabase-exports/`) |
| Vercel Production (`dreampathlearning.com`) | **LIVE & VERIFIED (`dpl_69XVVppKCCapiYkxWsPU5y2BxtNw`)** | `GET /api/health` → `200 OK` (`database: "connected"`), 16/16 endpoint & security checks passed, 9/9 Playwright E2E tests passed live. Exposed `NEXT_PUBLIC_OPENAI_KEY` & `NEXT_PUBLIC_GEMINI_API_KEY` removed from Vercel. |
| Vercel Git Branch Note | **Action Recommended** | GitHub default branch is `master`, while Vercel auto-deployed `master` pushes as `Preview`. Change Vercel Project Settings → Git → Production Branch to `master` so future pushes auto-deploy to Production. |
| Supabase Prod DB (`tiabtsfmbgaibyibxrie`) | **ACTIVE & POPULATED** | New `DreamPath-LMS` (`eu-west-2`, **PG 17.12**, `Agile Care Management` Pro org). All 26 Prisma tables migrated + all **1,976 records** imported (`7` users, `9` categories, `63` courses, `238` chapters, `1,525` questions, `11` subscriptions, `106` userProgress, `17` courseProgress). Verified live via `GET /api/health` → `200 OK`. |
| Legacy Supabase DBs (`wwjtdsbniynpiciqpbng` / `emwcwtaulvnbovodsidn`) | **INACTIVE (Deprecated)** | Superseded by `tiabtsfmbgaibyibxrie`. |
| Credit System Code | **In OneDrive Backup Only** | 13 files preserved in `C:\Users\gbase\OneDrive\I AM Success\dplms` (Task `T-01`) |

---

## Immediate Next Actions

1. **Rotate Previously Exposed Keys:** Rotate the OpenAI and Gemini keys that were previously stored in `NEXT_PUBLIC_OPENAI_KEY` / `NEXT_PUBLIC_GEMINI_API_KEY` (already removed from Vercel and codebase).
2. **Optional Vercel Setting:** In Vercel Dashboard → `dreampath-lms-platform` → Settings → Git, set **Production Branch** to `master` (and upgrade local CLI via `npm i -g vercel@latest`).
3. **Start Wave 1 Parallel Tasks** in [`docs/TASKS.md`](TASKS.md) (`T-01` Credit System port, `T-02` Stripe live Price IDs & Billing Portal, `T-04` dead `next-auth` cleanup, `T-05` medium/low bugs & domain unification, `T-07` Upstash Redis rate limiting).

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
