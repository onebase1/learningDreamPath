# DreamPath Learning — Agent Checkpoints (`docs/CHECKPOINTS.md`)

Append a new checkpoint entry at the top of this file after completing any significant milestone or task.

---

## Checkpoint 011 — Paid Course Card Labels, Canonical Plan Overlap Rules (`lib/billing-rules.ts`) & Honest 6-Month Pass Copy
- **Date:** 2026-12-08
- **Agent:** Antigravity
- **Branch:** `master`
- **Decisions & Rationale (Owner-Delegated):**
  1. **Paid Course Card Labels & `/browse` Banner:**
     - **Decision:** Pass `hasPaidAccess` from `getUserAccess(userId)` into `<CoursesList>` / `<CourseCard>` on `/search` and `/browse`. Paid users see **no** green `FREE` badge and `"Start"` (unstarted, indigo) / `"Continue"` (in progress) / `"Review"` (completed). Free users keep `"FREE"` badge + `"Try Free"` on free samples and `"Upgrade to View"` on locked PRO courses. Also replaced stale `"Free Trial: 2 courses per category"` / `"{N} FREE courses"` text on `/browse` with accurate paid vs. free status messaging.
     - **Why:** Treating `!locked` as `"FREE"` confused paying pass holders by labeling all 59 unlocked courses as `"FREE"` / `"Try Free"`.
  2. **Plan Overlap Rules (Single Source of Truth in `lib/billing-rules.ts`):**
     - **Decision:** Enforced identically in `/subscription` UI, `POST /api/subscription`, and `app/api/webhook/route.ts`:
       - **Pass → Pass (3M or 6M):** Allowed (`extend_pass`), stacks `newEnd = max(now, currentPeriodEnd) + durationDays` (preserves `PASS_6M` tier label if an active 6M holder adds 3M). UI labels: `"Extend with 3-Month Pass"` / `"Extend with 6-Month Pass"` with exact projected end date shown before checkout and in Stripe `custom_text.submit`.
       - **Pass → Monthly Flex:** **Blocked (`HTTP 409`, `blocked_pass_to_monthly`)** until the pass ends; button disabled (`"Access Active Until <date>"`). **Why block instead of `trial_end`?** Avoids Stripe `trial_end` edge cases (48h floor, adaptive pricing / payment-method restrictions) and eliminates surprise auto-renewals 3–6 months later.
       - **Monthly Flex → Pass (3M or 6M):** Allowed (`switch_to_pass`); webhook sets the existing recurring subscription to `cancel_at_period_end: true` (keeping every paid day) and stacks the pass days from `currentPeriodEnd`. UI labels: `"Switch to 3-Month Pass"` / `"Switch to 6-Month Pass"` with clear pre-checkout & Checkout submit copy. Webhook ignores subsequent `customer.subscription.updated`/`deleted` events from the old recurring sub so they can never clobber the active Exam Pass.
       - **Monthly Flex → Monthly Flex:** Blocked (`HTTP 409`, `blocked_already_monthly`); directs to Manage Billing.
       - **Pass → Free:** Blocked (`HTTP 400`, `blocked_pass_to_free`) so a direct POST cannot wipe a paid pass early.
  3. **6-Month Pass Promises:**
     - **Decision:** Removed unbacked `"Priority email support & early access to Speaking when launched"` from `config/subscription.ts` (replaced with `"Instant scoring, progress tracking & full review mode — plus all new OET courses added during your pass"`).
     - **Why:** `support@dreampathlearning.com` has no MX records yet and Speaking has no launch date; UK consumer law & trust favor promising only what is live today. Can easily be re-introduced and gated on `access.planId === "PASS_6M"` once mailbox & Speaking launch (noted in `docs/OWNER_TODO.md`).
- **Verification:** `npm run test:unit` (9/9 PASS), `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (`BUILD_EXIT=0`), deployed to Production and verified live via Playwright (`authenticated-student.spec.ts` 5/5 PASS covering free + paid PASS_3M + MONTHLY overlap & card labels).

---

## Checkpoint 010 — Stripe Sandbox Integration Complete (`acct_1UjzPlBZawp586WA`), Stripe SDK v23 (`2026-11-18.endive`), Pre-Checkout UK Consent & Live Checkout Verification
- **Date:** 2026-12-08
- **Agent:** Antigravity
- **Branch:** `master`
- **Summary of Changes:**
  - **Synced Sandbox Price IDs to Vercel (`production`, `preview`, `development`) & `.env`:** `STRIPE_PRICE_MONTHLY=price_1UkLcaBZawp586WA5gvHWH2m`, `STRIPE_PRICE_PASS_3M=price_1UkLdsBZawp586WAv0cgtD75`, `STRIPE_PRICE_PASS_6M=price_1UkLeGBZawp586WAybEkNyuN`.
  - **Stripe SDK v23.2.0 (`2026-11-18.endive` compatibility):** Upgraded `stripe` `13.11.0` → `23.2.0` (0 audit vulns), removed legacy `apiVersion: "2023-08-16"` pin in `lib/stripe.ts`, added dual-shape helpers in `app/api/webhook/route.ts` & `app/api/subscription/route.ts` reading `subscription.items.data[0].current_period_start/end` and `invoice.parent.subscription_details.subscription` (with legacy fallbacks), and mapped `subscription.pause_collection` → `status: "paused"` (no access in `lib/access.ts`).
  - **Sandbox `consent_collection` Unblocked + Durable UK CCR 2013 Pre-Checkout Consent:**
    - Put Stripe `consent_collection.terms_of_service` behind `STRIPE_REQUIRE_TOS_CONSENT="true"` (OFF in Sandbox while Stripe Public Details are locked; re-enable in Live).
    - Added required express UK digital-access & 14-day cancellation waiver checkbox on `/subscription` (`pricing-cards.tsx`), enforced server-side in `POST /api/subscription`, persisted timestamp + wording version (`2026-12-08-v1`) in `db.analytics` (`digital_access_consent`) & Stripe Session metadata, and surfaced via `custom_text.submit` in Checkout.
  - **DNS Mailbox Audit (`support@dreampathlearning.com`):** Confirmed `dreampathlearning.com` currently has **no MX records** on Hostinger DNS (`ns1.dns-parking.com`); logged in `docs/OWNER_TODO.md` to configure before Live Public Details.
  - **Defensive Env Trimming & Customer Recovery:** Re-uploaded `STRIPE_PRICE_*` env vars to Vercel cleanly without PowerShell `\r\n`, added `.trim()` across `config/subscription.ts`, `lib/stripe.ts`, `app/api/webhook/route.ts`, and `app/api/subscription/route.ts`, and added automatic `resource_missing` StripeCustomer recovery for seamless Sandbox ↔ Live transitions.
- **Verification:** `npm audit` (0 vulns), `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (`BUILD_EXIT=0`), deployed to Production and verified live Sandbox Checkout Session creation on `https://dreampathlearning.com/subscription`!

---

## Checkpoint 009 — Stripe Pre-Provisioning Hardening (Idempotency, Refunds/Failed Renewals, UK CCR 2013 Consent, Playable Skill Alignment)
- **Date:** 2026-12-08
- **Agent:** Antigravity
- **Branch:** `master`
- **Summary of Changes:**
  - **Webhook Idempotency & Lifecycle (`app/api/webhook/route.ts`, `lib/access.ts`):**
    - Made one-time Exam Pass fulfillment 100% idempotent via `pass:${session.id}` inside `db.$transaction` (duplicate webhook delivery cannot double-stack access days).
    - Auto-cancels any active recurring Monthly Flex subscription in Stripe when a subscriber upgrades to a 3M/6M Exam Pass; defers Monthly Flex billing via `subscription_data.trial_end` when an active Exam Pass holder subscribes to Monthly Flex (zero double-charging).
    - Added `invoice.payment_failed` handler (`status: "past_due"` with a 3-day grace window in `lib/access.ts` during Stripe Smart Retries) and `charge.refunded` handler (full refund revokes paid access immediately).
  - **UK Consumer Law Consent (`app/api/subscription/route.ts`, `app/legal/refund/page.tsx`):**
    - Added `consent_collection: { terms_of_service: "required" }` + UK CCR 2013 immediate-access / 14-day waiver `custom_text` on Checkout Sessions, and added matching `[Draft — For Owner / Legal Review]` section to `/legal/refund` (draft banner preserved).
  - **Playable Skill Alignment (`config/subscription.ts`, `oet-categories.tsx`):**
    - Removed `"Coming Soon"` from playable `Writing` category filter on `/search`, kept `Speaking` as `"Coming Soon"`, and reconciled `/subscription` feature bullets so they promise only playable skills.
  - **Updated Stripe Brief & Owner Todo (`docs/STRIPE_SETUP_BRIEF.md`, `docs/OWNER_TODO.md`):**
    - Recorded Sandbox (`acct_1UjzPlBZawp586WA`) & Live (`acct_1UkLJ2BDUL3crMUh`), minimum Restricted Key permissions, `tax_behavior: "inclusive"`, `tax_code: "txcd_10000000"`, all 6 webhook events, and Stripe Checkout Terms URL requirement.
- **Verification:** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (`BUILD_EXIT=0`), pushed to `origin/master` and promoted to Production.

---

## Checkpoint 008 — GBP Pricing Strategy, Unified `Course.planTier` Gating, Stripe Checkout/Pass Fulfillment & Stripe Agent Setup Brief
- **Date:** 2026-12-08
- **Agent:** Antigravity + 3 parallel market/economics research agents + 2 parallel `wave-worker` subagents
- **Branch:** `master`
- **Summary of Changes:**
  - **Market Research & Stripe Setup Brief (`docs/STRIPE_SETUP_BRIEF.md`):**
    - Benchmarked 10+ OET & AI exam-prep competitors (E2, Benchmark, Swoosh, SLC UK, OET Online, Official OET, PrepEx.ai, APEUni, AlfaPTE, Engnovate, LingoLeap, TestGlider), analyzed DreamPath's 63-course catalog & OpenAI COGS (~£0.75/active user/mo), and documented UK VAT / Stripe Adaptive Pricing considerations for Onebase Group Ltd.
    - Created a ready-to-paste Stripe Agent Setup Brief in [`docs/STRIPE_SETUP_BRIEF.md`](STRIPE_SETUP_BRIEF.md) for provisioning the dedicated DreamPath Learning Stripe account (separate from InStay `acct_1NhIPVIE0P1DhXlF`).
  - **Canonical GBP Pricing Ladder & Live Stripe Checkout:**
    - Replaced legacy USD/placeholder tiers in `config/subscription.ts` with GBP (£): **Free (£0)**, **Monthly Flex (£24/mo recurring)**, **3-Month Exam Pass (£59 one-time · 90 days, Most Popular)**, and **6-Month Complete Pass (£99 one-time · 180 days)**.
    - Wired `app/(main)/(routes)/subscription/_components/pricing-cards.tsx` directly to `PLAN_LIST`, `POST /api/subscription`, and `POST /api/subscription/portal` (current plan indicator, expiry date, Manage Billing button, signed-out sign-in redirects).
    - Upgraded `app/api/subscription/route.ts` (`GET` + `POST` supporting both `mode: "subscription"` and `mode: "payment"` with `STRIPE_PRICE_{MONTHLY,PASS_3M,PASS_6M}` and GBP `price_data` fallback) and `app/api/webhook/route.ts` (idempotent 90d/180d Exam Pass fulfillment stacking onto existing active pass windows).
    - Switched `lib/format.ts` and teacher course columns to `en-GB / GBP` (`£`); hid `/credits` from `sidebar-routes.tsx` for v1 (reserved for Phase 2 human/AI add-ons).
  - **Unified Access Gating & AI Cost Protection:**
    - Created single source of truth `lib/access.ts` (`getUserAccess`, `canAccessCourse`, `canAccessCourseTier`, `hasActivePaidAccess`) enforcing `status in ("active", "trialing")` and non-expired `currentPeriodEnd` (teachers always unlocked).
    - Wired unified gating into `actions/get-courses.ts`, `actions/get-dashboard-courses.ts`, `app/(course)/courses/[courseId]/page.tsx`, direct chapter URLs (`chapters/[chapterId]/page.tsx`), `course-sidebar.tsx`, and `/api/user-subscription`.
    - Protected OpenAI speaking/TTS endpoints (`speaking-feedback`, `roleplay-stream`, `tts`) behind `hasActivePaidAccess(userId)` (`403` for free accounts) and added `max_tokens` caps (`500` on `roleplay-stream`, `1500` on `interview`).
  - **Database Catalog Alignment (`scripts/assign-course-tiers.ts`):**
    - Backed up affected rows to gitignored `scripts/backups/`, unpublished **4** empty 0-question/0-chapter stub courses, kept **5** flagship `FREE` sample courses (1 per playable skill: Reading A, Reading B&C, Listening Nursing Mock 1, Listening Medicine Mock 6, Writing), and set **54** playable courses to `PRO`.
- **Verification:** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (`BUILD_EXIT=0`), deployed to Production (`https://dreampathlearning.com`), and verified live with both public (11/11) and signed-in (4/4) Playwright E2E suites.

---

## Checkpoint 007 — CRITICAL Fix: Listening Part B & Reading Question Ordering Mismatch
- **Date:** 2026-12-08
- **Agent:** Antigravity
- **Branch:** `master`
- **Root Cause:** Prisma queries fetching `chapter.questions` in `actions/get-chapter.ts`, `app/(course)/courses/[courseId]/results/page.tsx`, `app/api/courses/[courseId]/finish/route.ts`, and `lib/scoring/scoreCalculation.ts` used `questions: true` with **no `orderBy`**. PostgreSQL returned rows in scrambled order across **18 published chapters** (**all 10/10 Listening Mock Tests Part B** — e.g., Listening Mock Test 1 returned `[27, 29, 25, 28, 26, 30]`, causing `MCQCard` to label Q29 as Q26 — plus **3 Reading Part A** chapters out of `section_order` and **5 Reading Part B&C** chapters out of `questionNumber` order).
- **Summary of Changes:**
  - Created shared `QUESTION_ORDER_BY` in `lib/question-order.ts` (`section asc`, `section_order asc`, `questionNumber asc`, `createdAt asc`, nulls last) and applied it to all 4 Prisma `questions` queries.
  - Hardened `MCQCard.tsx` (`position === 3`) to display `question.questionNumber ?? (questionStartNumber + idx)`.
  - Added read-only audit script `scripts/audit-question-order.ts` and a CRITICAL Playwright regression test in `tests/e2e/authenticated-student.spec.ts` verifying Listening Part B renders Q25–Q30 in exact audio `questionNumber` order live on `https://dreampathlearning.com`.
- **Verification:** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (`BUILD_EXIT=0`), promoted to Production and verified live with Playwright signed-in E2E (4/4 passing).

---

## Checkpoint 006 — Signed-In Production Test Fixes (Course Thumbnails, Footer/Refund Policy, UX Polish, Playwright & Preview Docs)
- **Date:** 2026-12-08
- **Agent:** Antigravity + 3 parallel subagents (`image-generator`, 2x `wave-worker`)
- **Branch:** `master`
- **Summary of Changes:**
  - **Broken Course Images (Item 1):**
    - Audited all 26 DB tables via read-only `scripts/audit-legacy-media.ts` (60 `Course.imageUrl` hits on dead `dreampath-platform.com` + 3 `null` Medicine courses; 0 hits in chapters/PDFs/audio/attachments).
    - Stored all 5 category thumbnails statically under `public/images/courses/` (`reading-a.jpg`, `reading-bc.jpg`, `listening.jpg` copied from `public/images/`, plus matching brand-consistent `writing.jpg` & `speaking.jpg`).
    - Added `/scripts/backups/` to `.gitignore`, created `scripts/migrate-course-images.ts` (`--dry-run` + JSON backup), backed up & migrated all **63/63** courses (`0` remaining `dreampath-platform.com` or `null` URLs), and removed `dreampath-platform.com` from `next.config.js` `images.remotePatterns`.
    - Added reusable `components/course-image.tsx` (`onError` fallback placeholder) across `/search`, `/`, and `components/course-card.tsx`.
  - **Footer Links & Refund Policy (Item 2):**
    - Added `app/dashboard/page.tsx` redirecting to `/`, updated `"Student Portal"` & `/dashboard` links/redirects in `app/landing/page.tsx`, `subscription-navbar.tsx`, `app/onboarding/page.tsx`, `app/api/subscription/route.ts`, and fixed dead footer links in `app/(marketing)/layout.tsx`.
    - Created draft `app/legal/refund/page.tsx` styled like `/legal/terms`, marked **"Draft — Pending Owner Review"**, strictly matching existing FAQ refund wording; linked it from legal footers.
  - **UX Improvements (Item 4):**
    - Wrapped `/search` course cards in `<Link>` (whole card clickable) and converted completed courses (`progress === 100`) from disabled `"Completed"` to an enabled `"Review"` CTA + subtle Completed badge.
    - Fixed 80px desktop navbar clipping in `app/(dashboard)/layout.tsx` (`md:pl-60` → `md:pl-80`) and removed duplicate top-bar `<SearchInput />` on `/search` in `components/navbar-routes.tsx`.
    - Updated `app/(main)/(routes)/subscription/page.tsx` so signed-in users see the consistent dashboard `Sidebar` + `Navbar` shell while signed-out visitors retain the marketing header/footer.
  - **Playwright Tests & Docs (Items 3, 5, 6):**
    - Extended `tests/e2e/core-functionality.spec.ts` with internal footer 404 crawl (`/landing`, `/about`, `/legal/terms`, `/legal/refund`, `/dashboard`) and published course thumbnail `naturalWidth > 0` checks; added `tests/e2e/authenticated-student.spec.ts` for signed-in `/search`, PDF viewer, and `/subscription` sidebar checks.
    - Documented Pricing/GBP-USD decision items and Vercel Preview Clerk dev-key (`pk_test_`/`sk_test_`) requirements in `docs/OWNER_TODO.md` and `docs/HANDOFF.md`.
- **Verification:** `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (`BUILD_EXIT=0`), live Production + Playwright E2E verified on `https://dreampathlearning.com`.

---

## Checkpoint 005 — Wave 3 Complete (`T-03`: Next.js 16 + React 19 + Clerk v7 + Prisma 7 + ESLint 9 + Zod 4 + 0 Audit Vulns)
- **Date:** 2026-12-08
- **Agent / Task ID:** Antigravity + 3 subagents (`research`, 2x `wave-worker`) / `T-03`
- **Branch:** `master`
- **Summary of Changes:**
  - **Rich Text Modernization:** Uninstalled vulnerable `react-quill` and rewrote `components/editor.tsx` with TipTap 3 (`@tiptap/react`, `StarterKit`, `TextAlign`, `Placeholder`) and `components/preview.tsx` with `dompurify` HTML sanitization; removed unused packages (`uuid`, `@mapbox/rehype-prism`, `shadcn-ui`, `moment`, `lodash`, `xml2js`).
  - **Next.js 16.5.1 (Turbopack) + React 19.3.1 + Clerk v7.12.2:**
    - Migrated `middleware.ts` → `proxy.ts`, migrated all 30 App Router pages/layouts/API routes (`Promise<params>` / `Promise<searchParams>`, `use(params)` in client `unlock/page.tsx`) and 2 webhook `await headers()` calls.
    - Updated `next.config.js` (removed deprecated `eslint` block and unused `@svgr/webpack` override), moved `@uploadthing/react/styles.css` import to `app/layout.tsx`, moved Clerk `afterSignOutUrl="/"` to `<ClerkProvider>`, migrated `/api/user-subscription` from `getAuth` to `await auth()`, upgraded `framer-motion` (`12.x`) and `@headlessui/react`, and added `.npmrc` (`legacy-peer-deps=true`) for clean Vercel installs.
  - **ESLint 9.39.5 Flat Config:** Replaced `.eslintrc.json` + `next lint` with `eslint.config.mjs` (`eslint-config-next/core-web-vitals`) + `eslint .`; fixed all 11 strict React 19 hook rules errors (`ChapterContent`, `WritingQuizCard`, `credit-packages`, `chapters-list`, `credit-balance`, `sidebar-routes`, `DisplayDebug`, `useErrorRecovery`, `useExamProgress`).
  - **Prisma 7.10.1 (`@prisma/adapter-pg`):** Created `prisma.config.ts`, removed `url`/`directUrl` from `prisma/schema.prisma`, updated `lib/db.ts` and all 7 standalone `scripts/*.ts` to use `PrismaPg` + `pg.Pool`; verified live query (`63` courses) against `DreamPath-LMS`.
  - **Ecosystem & Security:** Upgraded `zod` `4.6.7`, `@hookform/resolvers` `7.0.12`, `react-hook-form` `7.93.0`, `openai` `6.49.0`, `query-string` `9.5.1`, `resend` `6.42.0`; fixed Zod 4 breaking changes (`lib/env-validation.ts` `error.issues`, `chapter-access-form.tsx`, `price-form.tsx`); added `"overrides": { "effect": "^3.22.6" }`.
- **Verification:**
  - `npm audit`: **0 vulnerabilities** (`0 critical, 0 high, 0 moderate, 0 low` — down from 73 / 22 critical)
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (`BUILD_EXIT=0`, Turbopack compile 3.6s, 54/54 static pages)
  - Local `next start` smoke test: `/api/health` → `200 {"status":"ok","database":"connected"}`, `/landing` → `200`, `/credits` → `307`, `/api/credits/balance` → `401`, `/api/user-subscription` → `200 {"planId":"FREE"}`
- **All Planned Waves (Waves 1, 2, 3) Complete.** Only manual owner actions in [`docs/OWNER_TODO.md`](OWNER_TODO.md) remain.

---

## Checkpoint 004 — Wave 1 Complete (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`) & Owner Todo Saved
- **Date:** 2026-12-08
- **Agent / Task IDs:** Antigravity + 5 parallel `wave-worker` subagents / `T-01`, `T-02`, `T-04`, `T-05`, `T-07`
- **Branch:** `master`
- **Summary of Changes:**
  - Created [`docs/OWNER_TODO.md`](OWNER_TODO.md) and linked it from `AGENTS.md` and `docs/HANDOFF.md` so future sessions automatically remind the owner about pending manual actions (key rotation, Vercel `main` → `master` branch, Stripe Price IDs, optional Upstash Redis).
  - **`T-01` (Credit System):** Ported & hardened all 13 credit system files from `OneDrive\I AM Success\dplms` (`lib/credit-service.ts`, `/api/credits/{balance,check,purchase,use}`, `/credits`, `/credits/history`, `/courses/[courseId]/unlock`, `CreditBalance`) with atomic `db.$transaction` credit deductions, server-side package allowlist, and `/credits` sidebar link.
  - **`T-02` (Stripe Billing):** Moved placeholder Price IDs to `STRIPE_PRICE_{BASIC,PRO,PREMIUM}`, added Stripe cancellation on downgrade to `FREE`, added `POST /api/subscription/portal`, re-enabled duplicate course purchase guard + price validation, and added idempotent credit & course fulfillment in `app/api/webhook/route.ts`.
  - **`T-04` (Dead Code & Package Cleanup):** Deleted 12 dead legacy files (`next-auth` components, `lib/gemini.ts`, `lib/gpt.ts`, `netlify.toml`, `project.doc`, `project_structure_*.txt`, root `course-enroll-button.tsx`) and 5 empty directories; reconciled `lib/env-validation.ts`; uninstalled `next-auth`, `@next-auth/prisma-adapter`, `@google/generative-ai`, and `@netlify/plugin-nextjs`.
  - **`T-05` (Bug Fixes & Branding):** Fixed `analytics-dashboard.tsx` crash, British/American spelling check in `finish/route.ts`, removed `feedbackfin`/`rowy-hooks` test script from `finish/page.tsx`, removed broken `admin/waitlist/[waitlist]/invite/route.ts`, fixed `publish/route.ts` 400 status, hardened `user-info/route.ts`, fixed invalid `"use state"` in `interview/page.tsx`, and unified support emails to `support@dreampathlearning.com`.
  - **`T-07` (Distributed Rate Limiting):** Upgraded `lib/rate-limit.ts` with Upstash Redis REST pipeline + automatic in-memory fallback and wired `aiRateLimit` / `betaAccessRateLimit` into `speaking-feedback`, `roleplay-stream`, `tts`, `interview`, and `beta-access`.
- **Verification:**
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (`BUILD_EXIT=0`)
  - Deployed & verified live on `https://dreampathlearning.com`
- **Next Wave:** Wave 3 (`T-03` — major Next.js 15/16 + React 19 + Prisma 7 + ESLint 9 + Zod 4 + `react-quill` replacement).

---

## Checkpoint 003 — GitHub Push, Vercel Production Live (`dreampathlearning.com`) & Full Functional Verification
- **Date:** 2026-12-08
- **Agent / Task ID:** Antigravity / `T-06` (Complete)
- **Branch:** `master` (synced with `origin/master`)
- **Production Deployment:** `dpl_69XVVppKCCapiYkxWsPU5y2BxtNw` (`https://dreampathlearning.com`, `Node 22.x`, Next.js `14.2.35`, Prisma `6.19.3`, Supabase PG `17.12`)
- **Summary of Changes:**
  - Made `Resend` and `OpenAI` SDK constructors lazy inside route handlers (`contact`, `tutor-application`, `email/send-writting`, `tts`) so Vercel never fails build-time page data collection if an optional API key is absent, and synced `RESEND_API_KEY` to Vercel.
  - Added `worker-src 'self' blob:` to CSP in `next.config.js` after live Playwright testing caught Clerk web-worker CSP warnings on `/sign-in`.
  - Pushed all commits to `origin/master` (with PII DB dumps scrubbed from git history) and promoted the verified GitHub build to Vercel Production (`dreampathlearning.com`).
  - Removed exposed `NEXT_PUBLIC_OPENAI_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY` environment variables from Vercel.
- **Verification:**
  - **16 / 16** live Production HTTP & security checks on `https://dreampathlearning.com`: **PASS** (`/api/health` → `200 {"status":"ok","database":"connected"}`, `/landing` → `200` with `Permissions-Policy: microphone=(self)`, `/admin/waitlist` & `/admin/analytics` → `307` to `/sign-in`, `/api/analytics` & `/api/courses/.../roleplay-stream` → `401`, all public marketing/legal/auth pages → `200`).
  - **Playwright E2E (`core-functionality.spec.ts`) live against `https://dreampathlearning.com`:** **9 / 9 PASSED** in 19.1s (Landing load `1088ms`, 4 pricing plans, mobile viewport, auth redirects, 63 published courses verified: 34 nursing, 8 medicine, 21 all).
  - Live Clerk Sign-In verified rendering on `https://dreampathlearning.com/sign-in`.
- **Open Follow-ups:**
  - Owner action: rotate the previously exposed OpenAI & Gemini API keys in OpenAI/Google consoles; set Vercel Production Git Branch from `main` → `master` (optional, so future `git push origin master` auto-deploys to Production instead of Preview).
  - Ready for Wave 1 parallel agent tasks in `docs/TASKS.md` (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`).

---

## Checkpoint 002 — New Supabase DB Provisioned (`tiabtsfmbgaibyibxrie`), All 1,976 Records Restored & Vercel Synced
- **Date:** 2026-12-08
- **Agent / Task ID:** Antigravity / `T-06` (Database Migration)
- **Branch:** `master`
- **Summary of Changes:**
  - Created new Supabase Pro project **`DreamPath-LMS`** (`tiabtsfmbgaibyibxrie`, `eu-west-2`, PostgreSQL 17.12) under **Agile Care Management** (`xekyxsnkpukvcawnerqk`) after legacy org `vogdbrapprhziguxhxlu` was under service restrictions.
  - Applied full Prisma DDL (`init_dreampath_schema`) and created [scripts/import-dreampath-export.ts](scripts/import-dreampath-export.ts).
  - Imported all **1,976 records** from `supabase-exports/supabase-export-2025-07-12T05-05-19-474Z.json`: `7` users, `9` categories, `63` courses, `238` chapters, `1,525` questions, `11` subscriptions, `106` userProgress, `17` courseProgress.
  - Updated `DATABASE_URL` and `DIRECT_URL` in local `.env`, `.env.production.local`, and Vercel (`production`, `preview`, `development`), plus added missing `NEXT_PUBLIC_APP_URL=https://dreampathlearning.com` in Vercel `production`.
- **Verification:**
  - Prisma row counts verified exact match (`1,976 / 1,976`)
  - Local `next start` smoke test `GET /api/health` → **`HTTP 200` `{"status":"ok","database":"connected"}`**
- **Open Blockers / Next:**
  - Confirm pushing `master` to `origin/master` and deploying to Vercel Production (`dreampathlearning.com`).
  - Run Playwright E2E suite against the new database (`T-06` remaining step) and execute Wave 1 parallel tasks (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`).

---

## Checkpoint 001 — Full Health Check, Security Hardening, Build Recovery & Agent Modernization
- **Date:** 2026-12-07
- **Agent:** Antigravity
- **Branch:** `master` (local, unpushed commits preserved + PII DB dumps scrubbed from unpushed git history)
- **Summary of Changes:**
  - Upgraded core dependencies safely within major lines: `next`, `@next/mdx`, `eslint-config-next` → `14.2.35` (patches CVE-2025-29927 + Next 14 CVEs), `@clerk/nextjs` → `^6.39.11`, `prisma` / `@prisma/client` → `6.19.3`, `axios` → latest, `openai` → `^4.104.0`; ran non-breaking `npm audit fix` (73 → 29 total vulns; 22 → 1 critical).
  - Fixed all Critical & High security vulnerabilities: removed browser-exposed OpenAI key (`lib/openaiClient.ts`, `addNewInterviewCard.tsx`), authenticated `/api/courses/.../roleplay-stream`, protected `/admin/waitlist`, `/admin/analytics`, `/api/analytics`, and `lib/teacher.ts`, fixed Svix raw-body verification in Clerk webhook, fixed Stripe webhook fulfillment (`checkout.session.completed` + subscription upsert by `userId`) & subscription checkout metadata/URLs, prevented email HTML injection & open email relay (`lib/sanitize.ts`), enforced teacher auth on UploadThing course/video uploads, added 25MB/MIME validation on speaking audio endpoints, fixed `Permissions-Policy: microphone=(self)` and `dreampathlearning.com` typo in `next.config.js`, guarded `DELETE /api/courses/.../progress`, and hardened waitlist invite code generation (`crypto.randomBytes`).
  - Fixed all 67 TypeScript errors and 30+ ESLint errors (root-caused `lib/db.ts` global typing, fixed `MCQCard.tsx` Rules of Hooks violation, fixed `Editor` named export & controlled value, fixed `SpeakingQuizCard` props in `ChapterBody.tsx`, removed 8 dead/commented-out/0-byte App Router files blocking Next.js build validator).
  - Added `GET /api/health` endpoint, `.vercelignore`, updated `.gitignore`, updated `README.md`, and created AI-agent documentation (`AGENTS.md`, `CLAUDE.md`, `docs/HEALTH_CHECK.md`, `docs/HANDOFF.md`, `docs/TASKS.md`, `docs/CHECKPOINTS.md`).
- **Verification:**
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (`BUILD_EXIT=0`, 52/52 static pages generated)
  - Vercel Preview deploy (`https://dreampath-lms-platform-5yhlf6zw4-baserabtinternetcs-projects.vercel.app`): Verified (see `docs/HANDOFF.md`)
- **Open Blockers / Next:**
  - Supabase prod DB `DreamPath` (`wwjtdsbniynpiciqpbng`) and dev DB (`emwcwtaulvnbovodsidn`) are `INACTIVE` — awaiting owner confirmation to restore.
  - Vercel env vars: add `NEXT_PUBLIC_APP_URL=https://dreampathlearning.com` in Production; delete & rotate `NEXT_PUBLIC_OPENAI_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY`.
  - Wave 1 parallel tasks ready in `docs/TASKS.md` (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`).

---

### Checkpoint Template (Copy for Future Checkpoints)
```markdown
## Checkpoint XXX — <Short Title>
- **Date:** YYYY-MM-DD
- **Agent / Task ID:** <agent> / <T-XX>
- **Branch / Commit:** <branch> (`<sha>`)
- **Summary of Changes:**
  - ...
- **Verification:**
  - `npx tsc --noEmit`: PASS/FAIL
  - `npm run lint`: PASS/FAIL
  - `npm run build`: PASS/FAIL
- **Open Blockers / Next:**
  - ...
```
