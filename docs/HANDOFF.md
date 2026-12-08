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
| Credit System Code | **PORTED & LIVE (`T-01`)** | All 13 files ported & hardened with atomic `db.$transaction` deductions, `/credits` sidebar link, and Stripe webhook fulfillment (`T-02`). |
| Wave 1 & Wave 2 Backlog | **ALL DONE** | `T-01`, `T-02`, `T-04`, `T-05`, `T-06`, `T-07` completed; only Wave 3 (`T-03`: Next 15/16 + React 19 + Prisma 7 breaking upgrade) remains. |

---

## Owner Action Items (Tracked Persistently)

See **[`docs/OWNER_TODO.md`](OWNER_TODO.md)** — always check for unchecked `[ ]` items and remind the owner when appropriate (currently pending: API key rotation, Vercel Production Branch `main` → `master`, real Stripe Price IDs, optional Upstash Redis).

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
