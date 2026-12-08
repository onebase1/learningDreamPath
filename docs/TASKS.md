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

## Wave 3 — Major Framework & Ecosystem Modernization (COMPLETED 2026-12-08)

### `[x]` T-03 — Major Upgrade: Next.js 16 + React 19 + Clerk v7 + ESLint 9 + Prisma 7 + Zod 4 + OpenAI v6 + TipTap 3 *(DONE 2026-12-08)*
- **Completed:**
  - [x] Replaced vulnerable/React-19-incompatible `react-quill` with TipTap 3 (`components/editor.tsx`) + DOMPurify (`components/preview.tsx`); removed unused `uuid`, `@mapbox/rehype-prism`, `shadcn-ui`, `moment`, `lodash`, and `xml2js`.
  - [x] Upgraded `next`, `@next/mdx`, `eslint-config-next` → `16.5.1` (Turbopack), `react`/`react-dom` → `19.3.1`, `@clerk/nextjs` → `7.12.2`, `framer-motion` → `12.x`, `@headlessui/react` → latest.
  - [x] Migrated `middleware.ts` → `proxy.ts`, migrated all 32 App Router pages/layouts/API routes/webhooks to strictly async `params`/`searchParams`/`headers()`, and updated `next.config.js` + `app/layout.tsx` (`afterSignOutUrl="/"`).
  - [x] Migrated ESLint 8 (`.eslintrc.json` + `next lint`) → ESLint 9.39.5 flat config (`eslint.config.mjs` + `eslint .`) and fixed all 11 strict React 19 hook rules errors.
  - [x] Upgraded Prisma `6.19.3` → `7.10.1` with `prisma.config.ts` and `@prisma/adapter-pg` + `pg` in `lib/db.ts` and all 7 standalone `scripts/*.ts` (verified live against `DreamPath-LMS`).
  - [x] Upgraded `zod` → `4.6.7`, `@hookform/resolvers` → `7.0.12`, `react-hook-form` → `7.93.0`, `openai` → `6.49.0`, `query-string` → `9.5.1`, `resend` → `6.42.0` (`effect` override `^3.22.6`).
- **Verification:** `npm audit` → **0 vulnerabilities** (`0 critical, 0 high, 0 moderate, 0 low`); `npx tsc --noEmit` → 0 errors; `npm run lint` → 0 errors; `npm run build` → `BUILD_EXIT=0` (Turbopack compile 3.6s); local + live Production smoke & Playwright E2E verified.
