# DreamPath Learning — Full Health Check Report

**Date:** 2026-12-07  
**Repository:** `C:\Users\gbase\lms-tutorial - test-live` (`onebase1/learningDreamPath`, branch `master`)  
**Vercel Project:** `dreampath-lms-platform` (`prj_uX53TEVOVF2ddIU6EQ7izhe9Xt6V`, domain `dreampathlearning.com`)

---

## Executive Summary

The repository had not been actively deployed since **27 Feb 2025** (production) and **12 Jul 2025** (19 unpushed local commits). The health check uncovered:
1. **Both Supabase databases are `INACTIVE` (paused due to inactivity)** — requires owner reactivation.
2. **All Vercel preview builds since 4 Jul 2025 failed** due to ESLint + TypeScript build errors.
3. **Critical security issues**, including a client-exposed OpenAI API key, an unauthenticated OpenAI streaming endpoint, unauthenticated `/admin/waitlist` PII & invite-code exposure, broken Stripe/Clerk webhooks, IDOR/mass-assignment bugs, and Next.js 14.2.5 CVEs (including CVE-2025-29927 middleware auth bypass).
4. **Live production database backups (7 users, 11 subscriptions, 63 courses) were accidentally committed** inside unpushed local commits (`cfc5f46`, `d50af37`).
5. **The Credit System code (13 files)** exists in `C:\Users\gbase\OneDrive\I AM Success\dplms` (last edited Feb 22, 2025) but was omitted when migrating to this folder.

All **critical code, security, build, lint, TypeScript, and non-breaking dependency fixes** were implemented and verified immediately. Larger/breaking initiatives are organized into parallel-ready tasks in [`docs/TASKS.md`](TASKS.md).

---

## 1. Infrastructure & External Services Audit

### Database (Supabase PostgreSQL)
| Role | Supabase Project | Ref | Region | Postgres | Status |
|---|---|---|---|---|---|
| Production (`.env`) | `DreamPath` | `wwjtdsbniynpiciqpbng` | `eu-west-2` | 15.8.1.105 | **INACTIVE (Paused)** |
| Dev (`.env.supabase-dev`) | `Love Care Home App` | `emwcwtaulvnbovodsidn` | `eu-central-1` | 15.8.1.111 | **INACTIVE (Paused)** |

- **Connection test result:** `FATAL: (ENOTFOUND) tenant/user postgres.wwjtdsbniynpiciqpbng not found` (standard Supabase paused-project pooler response).
- **Org capacity check:** Organization `vogdbrapprhziguxhxlu` currently has 1 active project (`GuestGlow-AI-Platform`), leaving room on the free tier to restore `DreamPath` (`wwjtdsbniynpiciqpbng`).
- **Action needed from owner:** Confirm whether to restore `DreamPath` (`wwjtdsbniynpiciqpbng`) via Supabase Dashboard or MCP `restore_project`.

### Vercel (`dreampath-lms-platform`)
- **Last Ready Production deploy:** 27 Feb 2025 (649 days ago).
- **Last 3 Preview deploys (4 Jul 2025):** All `Error` because commit `df6ca1c` enabled strict ESLint/TS during builds while 30+ `react/no-unescaped-entities` and TS errors existed.
- **Environment variable issues found via `vercel env ls`:**
  1. `NEXT_PUBLIC_APP_URL` is configured for `Preview, Development` ONLY — **missing in `Production`**! (Mitigated in code with origin fallback, but should still be set to `https://dreampathlearning.com` in Vercel Production.)
  2. `NEXT_PUBLIC_OPENAI_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY` are configured across all Vercel environments — **should be deleted from Vercel** (and keys rotated) now that the client-side OpenAI usage has been removed.
  3. Dead `NEXTAUTH_URL` / `NEXTAUTH_SECRET` env vars remain in Vercel from pre-Clerk setup.
  4. `OPENAI_API_KEY` is present in Vercel and `.env.production.local`, but missing from local `.env` (needed for local Whisper/roleplay testing).

---

## 2. Critical & High Issues Fixed Automatically

| # | Severity | Issue | Fix Applied |
|---|---|---|---|
| 1 | **Critical** | Next.js `14.2.5` vulnerable to CVE-2025-29927 (middleware auth bypass) + multiple CVEs; 73 total npm vulnerabilities (22 critical, 29 high) | Upgraded `next`, `@next/mdx`, `eslint-config-next` → `14.2.35`, `@clerk/nextjs` → `^6.39.11`, `prisma` / `@prisma/client` → `6.19.3`, `axios` → latest, `openai` → `^4.104.0`, and ran non-breaking `npm audit fix` (reduced to 1 critical / 12 high — all remaining require Next 15/16 / Prisma 7 / Zod 4 major upgrades tracked in `docs/TASKS.md`). |
| 2 | **Critical** | Client-side OpenAI key exposure (`NEXT_PUBLIC_OPENAI_KEY`, `dangerouslyAllowBrowser: true`, `console.log("API Key:", openai)`) in `lib/openaiClient.ts` & `addNewInterviewCard.tsx` | Converted `lib/openaiClient.ts` to server-only (`OPENAI_API_KEY`), removed `console.log`, updated `addNewInterviewCard.tsx` to call `/api/interview`, hardened `/api/interview/route.ts` with 401 JSON response & `json_object` format. |
| 3 | **Critical** | Unauthenticated OpenAI streaming proxy in `app/api/courses/[courseId]/chapters/[chapterId]/roleplay-stream/route.ts` | Added Clerk `auth()` check, message/length validation, error handling, and proper stream error handling. |
| 4 | **Critical** | Unauthenticated `/admin/waitlist` & `/admin/analytics` exposing user emails & beta invite codes; `isTeacher(undefined)` bypassed when env unset | Added `/admin(.*)` to `middleware.ts` protected routes, enforced server-side `auth()` + `isTeacher(userId)` in both admin pages and `/api/analytics`, hardened `lib/teacher.ts` truthiness checks. |
| 5 | **Critical** | Broken Stripe webhook fulfillment (missing `checkout.session.completed`, missing `subscription_data.metadata`, upsert failing on unique `userId`) & `undefined` base URLs in checkout/subscription | Rewrote `app/api/webhook/route.ts` to handle `checkout.session.completed` + `customer.subscription.{created,updated,deleted}` upserting by `userId`; fixed `app/api/subscription/route.ts` and `checkout/route.ts` base URL fallbacks and `subscription_data.metadata`. |
| 6 | **Critical** | Clerk webhook (`app/api/webhook/clerk/route.ts`) verified `JSON.stringify(await req.json())` instead of raw body, logged full PII, and wrote lowercase `planId: 'free'` | Switched to `await req.text()`, removed PII console dump, normalized `planId: 'FREE'`. |
| 7 | **Critical** | Open email relay & HTML injection in `/api/tutor-application`, `/api/contact`, `/api/email/send-writting` | Added `lib/sanitize.ts` (`escapeHtml`), input validation, rate limiting, and locked `/api/email/send-writting` to send only to the authenticated Clerk user's own email. |
| 8 | **Critical** | `Permissions-Policy: microphone=()` in `next.config.js` blocked Whisper speaking recorder; `dreampatlearning.com` typo in `images.remotePatterns`; missing YouTube/Clerk CSP allowances | Updated `next.config.js` to `microphone=(self)`, fixed `dreampathlearning.com`, added `img.clerk.com`, `utfs.io`, and YouTube `frame-src`. |
| 9 | **High** | React Rules of Hooks crash (`React.useMemo` inside `.map()` callback) in `MCQCard.tsx` | Hoisted memoization to top-level `optionsByQuestionId` map with safe JSON parsing. |
| 10 | **High** | IDOR in `/api/feedback/submit` (trusted client `body.userId`) and `/api/courses/[courseId]/chapters/reorder` (missing `courseId` filter) | Bound feedback strictly to authenticated Clerk `userId`; scoped reorder updates with `updateMany({ where: { id, courseId } })`. |
| 11 | **High** | Mass assignment in `PATCH /api/courses/[courseId]` and `PATCH /api/courses/[courseId]/chapters/[chapterId]` | Replaced raw `...values` spreads with explicit field allowlists. |
| 12 | **High** | UploadThing allowed any student to upload 512GB course videos; speaking audio endpoints lacked size/MIME limits; `speaking-feedback` ignored `scenario` & double-closed stream | Enforced `isTeacher(userId)` on teacher upload endpoints; added 25MB/MIME checks on speaking endpoints; wired `scenario` into GPT prompt and fixed stream close. |
| 13 | **High** | Weak waitlist invite codes (`Math.random()`) & unguarded `DELETE /api/courses/.../progress` section range | Upgraded waitlist codes to `crypto.randomBytes(6)` + validation + rate limit; guarded `positionRange` before `deleteMany`. |
| 14 | **High** | 67 TypeScript errors & 30+ ESLint errors blocking `npm run build` / Vercel deploys | Fixed `lib/db.ts` global typing, `tsconfig.json` script exclusion, `middleware.ts` invalid Clerk option, `components/editor.tsx` named export + controlled `value` prop, `ChapterBody.tsx` `SpeakingQuizCard` props, `OnboardingFlow.tsx` `ExperienceLevel` export, `actions/get-courses.ts` null narrowing, and all JSX entity escapes. |
| 15 | **High** | PII database dumps (`backups/`, `supabase-exports/`) & Playwright artifacts committed in unpushed git commits | Added `backups/`, `supabase-exports/`, `playwright-report/`, `test-results/`, `*.log` to `.gitignore` and scrubbed them from git tracking before pushing. |
| 16 | **Improvement** | No health check endpoint, stale `package.json` name/engines, broken `/terms` link, redundant font preload & `maximum-scale=1.0` in `app/layout.tsx` | Added `GET /api/health` (DB connectivity check), updated `package.json` (`dreampath-lms-platform`, `engines.node >= 20`), fixed `/legal/terms` link, cleaned up `app/layout.tsx`. |

---

## 3. Remaining Items (Action Required / Backlog)

- **Owner Actions Required:**
  1. Reactivate Supabase project `DreamPath` (`wwjtdsbniynpiciqpbng`) — confirm if you want an agent to call `restore_project`.
  2. In Vercel (`dreampath-lms-platform`), add `NEXT_PUBLIC_APP_URL=https://dreampathlearning.com` to **Production**, delete `NEXT_PUBLIC_OPENAI_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY`, and **rotate the exposed OpenAI/Gemini API keys**.
  3. Replace placeholder Stripe Price IDs in `config/subscription.ts` (`price_BASIC_XYZ`, etc.) with real Stripe Price IDs (see Task `T-02`).
- **Major / Architectural Tasks:** Tracked in [`docs/TASKS.md`](TASKS.md) for parallel or sequential agent execution.
