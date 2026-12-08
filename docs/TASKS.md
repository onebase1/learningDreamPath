# DreamPath Learning — Agent Task Backlog (`docs/TASKS.md`)

Tasks are organized into **Parallel Waves** with explicit file ownership so multiple AI agents can work simultaneously without merge conflicts, or a single agent can execute them one by one.

**Status legend:** `[ ]` Todo · `[~]` In Progress · `[x]` Done · `[!]` Blocked

---

## Wave 1 — Independent Parallel Tracks (COMPLETED 2026-12-08)

> All 5 Wave 1 tracks (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`) executed in parallel and verified cleanly.

### `[x]` T-01 — Port & Integrate the Credit System from OneDrive Backup *(DONE 2026-12-08)*
- Ported & hardened 13 files (`lib/credit-service.ts`, `app/api/credits/{balance,check,purchase,use}/route.ts`, `app/(dashboard)/(routes)/credits/**`, `app/(dashboard)/_components/credit-balance.tsx`, `app/(course)/courses/[courseId]/unlock/page.tsx`) with atomic `db.$transaction` deductions, server-side package/price allowlist, Stripe webhook fulfillment (`checkout.session.completed`), and sidebar `/credits` link.

### `[x]` T-02 — Complete Stripe Billing Production Readiness *(DONE 2026-12-08)*
- Replaced placeholder Stripe Price IDs in `config/subscription.ts` with `STRIPE_PRICE_{BASIC,PRO,PREMIUM}` env vars, added Stripe cancellation on downgrade to `FREE`, created `POST /api/subscription/portal`, re-enabled duplicate course purchase guard + price validation in checkout, and added idempotent credit & course fulfillment in `app/api/webhook/route.ts`.

### `[x]` T-04 — Remove Dead `next-auth`, Legacy AI Files, and Unused Assets *(DONE 2026-12-08)*
- Deleted 12 dead files (`components/Providers.tsx`, `SignInButton.tsx`, `UserAccountNav.tsx`, `UserAvatar.tsx`, `lib/gemini.ts`, `lib/gpt.ts`, root `course-enroll-button.tsx`, `netlify.toml`, `generate-structure.bat`, `project.doc`, `project_structure_*.txt`) and 5 empty directories; reconciled `lib/env-validation.ts`; uninstalled `next-auth`, `@next-auth/prisma-adapter`, `@google/generative-ai`, and `@netlify/plugin-nextjs`.

### `[x]` T-05 — Fix Medium/Low Code Bugs and Branding Consistency *(DONE 2026-12-08)*
- Fixed `analytics-dashboard.tsx` crash, fixed bidirectional British/American spelling check in `finish/route.ts`, removed third-party `unpkg.com/feedbackfin` & `rowy-hooks` test script from `finish/page.tsx`, deleted dead `admin/waitlist/[waitlist]/invite/route.ts`, fixed `publish/route.ts` 400 status, wrapped `user-info/route.ts` in `try/catch` + `force-dynamic`, removed invalid `"use state"` directive in `interview/page.tsx`, and unified `dreampath.co.uk` → `support@dreampathlearning.com`.

### `[x]` T-07 — Distributed Rate Limiting for Serverless Production *(DONE 2026-12-08)*
- Upgraded `lib/rate-limit.ts` with `createDistributedRateLimit` using Upstash Redis REST `/pipeline` (zero extra deps) + automatic in-memory fallback, and wired `aiRateLimit` (20 req/10m) into `speaking-feedback`, `roleplay-stream`, `tts`, `interview` and `betaAccessRateLimit` (10 req/15m) into `beta-access`.

---

## Wave 2 — Database Reactivation & End-to-End Verification (Depends on Owner DB Activation)

### `[x]` T-06 — Database Migration, Production Deploy & Live Playwright E2E Verification
- **Priority:** High — **COMPLETED (2026-12-08)**
- **Completed:**
  - [x] Provisioned `DreamPath-LMS` (`tiabtsfmbgaibyibxrie`, `eu-west-2`, **PostgreSQL 17.12**) under `Agile Care Management` Pro org.
  - [x] Applied Prisma schema & imported all **1,976 records** (`63` courses, `238` chapters, `1,525` questions, `9` categories, `7` users, `11` subscriptions, `106` userProgress, `17` courseProgress).
  - [x] Synced `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_APP_URL`, and `RESEND_API_KEY` to Vercel, removed exposed `NEXT_PUBLIC_OPENAI_KEY` & `NEXT_PUBLIC_GEMINI_API_KEY`, and promoted to Vercel Production (`https://dreampathlearning.com`).
  - [x] Verified `GET https://dreampathlearning.com/api/health` → `200 { status: "ok", database: "connected" }`, 16/16 live endpoint & security checks passed, and **9/9 Playwright E2E tests (`core-functionality.spec.ts`) passed live** against `https://dreampathlearning.com`.
- **Optional follow-up:** Drop unused `Account` and `Session` NextAuth tables after `T-04` completes.

---

## Wave 3 — Major Framework & Ecosystem Modernization (Breaking Changes — Run Sequentially)

### `[ ]` T-03 — Major Upgrade: Next.js 15/16 + React 19 + ESLint 9 + Prisma 7 + Zod 4 + OpenAI v5+
- **Priority:** Medium-High (resolves the remaining 1 critical / 12 high `npm audit` items that require breaking major bumps)
- **Why Deferred to Wave 3:** Requires codemods & breaking API migrations across the whole app (`async params`, `async cookies()` / `headers()`, React 19 peer deps including `react-quill` → TipTap/Lexical replacement, ESLint flat config, Prisma 7 adapter changes, Zod v4 schema changes).
- **Sub-steps (can be split into sub-PRs):**
  1. Replace deprecated `react-quill` (also removes `quill` XSS vulnerability) with TipTap or Lexical.
  2. Upgrade `next` 14 → 15 → 16 using `npx @next/codemod@canary upgrade` (update `headers()`, `cookies()`, route `params` to `await`).
  3. Upgrade `react` & `react-dom` to 19 and `@clerk/nextjs` to v7 (`@clerk/react`).
  4. Upgrade `eslint` to 9 (flat config) & `eslint-config-next` to match Next.js.
  5. Upgrade `prisma` / `@prisma/client` to 7.x, `zod` to 4.x, `openai` to latest, `query-string` to 9.x, `uuid` to 11+.
- **Acceptance Criteria:** `npm audit --audit-level=high` reports 0 high/critical vulnerabilities; full `npm run build` & Playwright E2E pass.
