# DreamPath Learning — Agent Task Backlog (`docs/TASKS.md`)

Tasks are organized into **Parallel Waves** with explicit file ownership so multiple AI agents can work simultaneously without merge conflicts, or a single agent can execute them one by one.

**Status legend:** `[ ]` Todo · `[~]` In Progress · `[x]` Done · `[!]` Blocked

---

## Wave 1 — Independent Parallel Tracks (No Shared Files)

> Agents can run **T-01, T-02, T-04, T-05, T-07** in parallel right now (even before DB reactivation for code changes).

### `[ ]` T-01 — Port & Integrate the Credit System from OneDrive Backup
- **Priority:** High
- **Parallel Safe:** Yes (owns `lib/credit-service.ts`, `app/api/credits/**`, `app/(dashboard)/(routes)/credits/**`, `app/(dashboard)/_components/credit-balance.tsx`, `app/(course)/courses/[courseId]/unlock/**`)
- **Source Reference:** `C:\Users\gbase\OneDrive\I AM Success\dplms` (13 files last edited Jan–Feb 2025; Prisma schema already includes `User.credits`, `CreditUsage`, `CreditPurchase`).
- **Scope:**
  1. Port the 13 credit files and audit them for security (Clerk `auth()`, Stripe webhook fulfillment, atomic Prisma `$transaction` credit deductions to prevent race conditions).
  2. Wire credit checkout completion into `app/api/webhook/route.ts` (coordinate if T-02 also edits webhook).
  3. Decide/document credit cost per AI Whisper speaking feedback session and wire optional deduction check.
  4. Re-enable sidebar link and navbar credit balance display.
- **Acceptance Criteria:** `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass; credit purchase/balance/use endpoints verified.

### `[ ]` T-02 — Complete Stripe Billing Production Readiness
- **Priority:** High
- **Parallel Safe:** Yes (owns `config/subscription.ts`, `app/api/subscription/route.ts`, `app/api/courses/[courseId]/checkout/route.ts`, `app/api/webhook/route.ts`)
- **Scope:**
  1. Move hardcoded placeholder Stripe Price IDs (`price_BASIC_XYZ`, `price_PRO_XYZ`, `price_PREMIUM_XYZ`) in `config/subscription.ts` to environment variables (`STRIPE_PRICE_BASIC`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_PREMIUM`).
  2. When downgrading to `FREE` in `app/api/subscription/route.ts`, cancel the active Stripe subscription (`stripe.subscriptions.update(..., { cancel_at_period_end: true })`) before clearing local state so users are not double-billed.
  3. Add a Stripe Customer Portal endpoint (`/api/subscription/portal`) so subscribers can manage payment methods and cancel directly.
  4. Re-enable the commented-out duplicate purchase guard and validate `course.price > 0` in `app/api/courses/[courseId]/checkout/route.ts`.
- **Acceptance Criteria:** No placeholder price IDs in repo; downgrade cancels Stripe subscription; build passes.

### `[ ]` T-04 — Remove Dead `next-auth`, Legacy AI Files, and Unused Assets
- **Priority:** Medium
- **Parallel Safe:** Yes (owns `components/Providers.tsx`, `components/SignInButton.tsx`, `components/UserAccountNav.tsx`, `components/UserAvatar.tsx`, `lib/gemini.ts`, `lib/gpt.ts`, commented-out API routes, `netlify.toml`, stray root files)
- **Scope:**
  1. Uninstall unused `next-auth`, `@next-auth/prisma-adapter`, `@google/generative-ai`, and `@netlify/plugin-nextjs` after confirming zero imports.
  2. Delete unused legacy files: `components/Providers.tsx`, `components/SignInButton.tsx`, `components/UserAccountNav.tsx`, `components/UserAvatar.tsx`, `lib/gemini.ts`, `lib/gpt.ts`, `course-enroll-button.tsx` (root), `netlify.toml`, `generate-structure.bat`, `project.doc`, `project_structure_*.txt`.
  3. Delete empty directories (`app/test-clerk/`, `app/waitlist/`, `app/landing/course-preview/[courseId]/`, `app/api/courses/[courseId]/chapters/[chapterId]/save-temporary-answer/`) and the 6 completely commented-out API route files.
  4. Reconcile `lib/env-validation.ts` with actual AWS/Clerk/Stripe/OpenAI env vars (or remove if unused).
- **Acceptance Criteria:** Clean `package.json`, zero broken imports, `npm run build` succeeds.

### `[ ]` T-05 — Fix Medium/Low Code Bugs, Branding Consistency, and Image Optimization
- **Priority:** Medium
- **Parallel Safe:** Yes (owns `app/admin/analytics/_components/**`, `app/api/courses/[courseId]/finish/route.ts`, `app/(course)/courses/[courseId]/finish/page.tsx`, `app/api/admin/waitlist/[waitlist]/invite/route.ts`, `app/(marketing)/**`, `components/*.tsx`)
- **Scope:**
  1. Fix `app/admin/analytics/_components/analytics-dashboard.tsx` crash (`data.betaStats._count.id` vs `/api/analytics` returning `invitedCount`).
  2. Fix `app/api/courses/[courseId]/finish/route.ts:29-36` (`return true` inside `.forEach()` breaks British/American spelling matching — use `.some()`).
  3. Remove hardcoded third-party `unpkg.com/feedbackfin` script & `rowy-hooks.run.app` test webhook (`test@example.com`) from `app/(course)/courses/[courseId]/finish/page.tsx`.
  4. Remove or fix broken redundant route `app/api/admin/waitlist/[waitlist]/invite/route.ts` (`params.waitlistId` vs `[waitlist]`).
  5. Fix `app/api/courses/[courseId]/publish/route.ts:38` (return `400` instead of `401` for missing fields), add `try/catch` to `app/api/user-info/route.ts`, remove invalid `"use state"` directive in `app/(dashboard)/(routes)/interview/page.tsx`.
  6. Unify support/contact emails to `dreampathlearning.com` (replace `dreampath.co.uk` and `dreampath-platform.com` references).
  7. Replace `<img>` tags flagged by ESLint warnings with `next/image` where appropriate.
- **Acceptance Criteria:** Zero ESLint warnings on touched files, `npm run build` passes.

### `[ ]` T-07 — Distributed Rate Limiting for Serverless Production
- **Priority:** Medium
- **Parallel Safe:** Yes (owns `lib/rate-limit.ts` and rate-limit middleware integration on AI endpoints)
- **Scope:**
  1. Replace the in-memory `Map` in `lib/rate-limit.ts` (which resets across Vercel serverless invocations) with Upstash Redis (`@upstash/ratelimit`) with graceful in-memory fallback for local dev.
  2. Apply per-user rate limits to expensive OpenAI endpoints (`/api/courses/.../speaking-feedback`, `/api/courses/.../roleplay-stream`, `/api/tts`, `/api/interview`) and `/api/beta-access`.
- **Acceptance Criteria:** Rate limits enforce across serverless instances; local dev still works without Redis credentials.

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
