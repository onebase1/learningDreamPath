# DreamPath Learning — Session Handoff (`docs/HANDOFF.md`)

**Last Updated:** 2026-12-08  
**Active Local Repo:** `C:\Users\gbase\lms-tutorial - test-live`  
**Git Remote:** `https://github.com/onebase1/learningDreamPath.git` (branch: `master`)  
**Vercel Project:** `dreampath-lms-platform` (`prj_uX53TEVOVF2ddIU6EQ7izhe9Xt6V`) · Production domain: `https://dreampathlearning.com`

---

## Current Project State

| Area | Status | Details |
|---|---|---|
| Core Stack | **MODERNIZED (Wave 3 `T-03`)** | Next.js `16.5.1` (Turbopack), React `19.3.1`, Clerk `7.12.2`, Prisma `7.10.1` (`@prisma/adapter-pg`), ESLint `9.39.5` flat config, Zod `4.6.7`, OpenAI `6.49.0`, Resend `6.42.0`, TipTap `3.35.2` + DOMPurify |
| Security Audit (`npm audit`) | **0 VULNERABILITIES** | Down from 73 vulnerabilities (22 critical) at initial health check to `0 critical, 0 high, 0 moderate, 0 low` |
| Local Verification | **ALL PASSING** | `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), `npm run build` (`BUILD_EXIT=0`, 3.6s Turbopack compile), local runtime smoke test verified |
| Supabase Prod DB (`tiabtsfmbgaibyibxrie`) | **ACTIVE & POPULATED** | `DreamPath-LMS` (`eu-west-2`, **PG 17.12**, `Agile Care Management` Pro org). 59 published playable courses (`5` FREE flagship samples, `54` PRO paid courses; 4 empty stubs unpublished), deterministic question ordering (`lib/question-order.ts`), all 63 course thumbnails served statically from `public/images/courses/`. |
| Pricing & Billing | **GBP LADDER LIVE (`docs/STRIPE_SETUP_BRIEF.md`)** | Free (`£0`), Monthly Flex (`£24/mo`), 3-Month Exam Pass (`£59 / 90d`), 6-Month Complete Pass (`£99 / 180d`); unified `lib/access.ts` (`Course.planTier`) gating across UI, course/chapter pages & AI routes; `/credits` hidden for v1. Ready for dedicated DreamPath Stripe account under Onebase Group Ltd. |
| Legacy Supabase DBs (`wwjtdsbniynpiciqpbng` / `emwcwtaulvnbovodsidn`) | **INACTIVE (Deprecated)** | Superseded by `tiabtsfmbgaibyibxrie`. |
| All Planned Waves (`T-01`–`T-07`) | **100% COMPLETE** | Wave 1 (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`), Wave 2 (`T-06`), and Wave 3 (`T-03`) are all complete. |

---

## Owner Action Items (Tracked Persistently)

See **[`docs/OWNER_TODO.md`](OWNER_TODO.md)** — always check for unchecked `[ ]` items and remind the owner when appropriate:
1. Rotate previously exposed OpenAI & Gemini API keys.
2. Switch Vercel Production Git Branch from `main` → `master` so pushes to `master` auto-deploy directly to Production.
3. Add real Stripe Price IDs (`STRIPE_PRICE_BASIC`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_PREMIUM`) to Vercel & `.env`.
4. (Optional) Configure Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) for distributed rate limiting.
5. Resolve Pricing & Currency Consistency (GBP vs USD, tier/credit prices, 30/60/90-day vs 12-month credit expiry) and review/approve the draft `/legal/refund` page.
6. Set Clerk development keys (`pk_test_...` / `sk_test_...`) on the Vercel **Preview** environment so Clerk sign-in works on `*.vercel.app` preview deployments.

---

## How the Next Agent Should Resume

1. Read [`AGENTS.md`](../AGENTS.md), [`docs/OWNER_TODO.md`](OWNER_TODO.md), and [`docs/CHECKPOINTS.md`](CHECKPOINTS.md).
2. Check [`docs/OWNER_TODO.md`](OWNER_TODO.md) for any unchecked owner action items and remind the owner if relevant.
3. Note Vercel deployment quirk until owner completes item #2 above: pushes to `origin/master` build as Preview deployments — promote verified Preview builds to Production with:
   `vercel promote <preview-url> --scope baserabtinternetcs-projects --yes`
   - **Important (Preview Auth Limitation):** `*.vercel.app` preview URLs **cannot** be used to test Clerk sign-in until Preview Clerk development keys (`pk_test_...` / `sk_test_...`) are configured in Vercel (see `docs/OWNER_TODO.md` #6). Preview currently inherits the production `pk_live_` key locked to `dreampathlearning.com`.
4. Optional cleanups / next feature work: drop legacy unused `Account` and `Session` NextAuth tables in Supabase via a Prisma migration when desired, or begin new feature work directly on `master`.
