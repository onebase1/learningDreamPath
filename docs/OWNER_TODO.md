# Owner Action Items (`docs/OWNER_TODO.md`)

> **INSTRUCTION FOR AI AGENTS:** At the start of any new session on this repo (or when wrapping up), check this list. If any item is still unchecked (`[ ]`), briefly remind/ask the owner whether they're ready to complete it. Mark items `[x]` with a date once confirmed done.

---

## Pending Owner Actions

### `[ ]` 1. Rotate Previously Exposed OpenAI & Gemini API Keys (Security — High)
- **Context:** Earlier commits had `NEXT_PUBLIC_OPENAI_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY` exposed to client browsers. Both have already been removed from the codebase and deleted from Vercel (`2026-12-08`), so nothing in the app relies on them anymore.
- **Action needed:**
  1. Rotate/revoke the old OpenAI key in [OpenAI Platform API Keys](https://platform.openai.com/api-keys) and update `OPENAI_API_KEY` in Vercel (and local `.env`) if it was the same key.
  2. Rotate/revoke the old Gemini key in [Google AI Studio](https://aistudio.google.com/apikey).

### `[ ]` 2. Set Vercel Production Git Branch to `master` (Deployment — Medium)
- **Context:** GitHub repo `onebase1/learningDreamPath` uses `master` as its default branch, while Vercel `dreampath-lms-platform` treats `master` pushes as `Preview` deployments (requiring manual `vercel promote` to update `dreampathlearning.com`).
- **Action needed:**
  1. Open [Vercel Project Settings → Git](https://vercel.com/baserabtinternetcs-projects/dreampath-lms-platform/settings/git) and change **Production Branch** from `main` to `master`.
  2. *(Optional)* Update local Vercel CLI via `npm i -g vercel@latest` (currently `48.10.5` vs `68.7.0`).

### `[ ]` 3. Dedicated DreamPath Stripe Account (Onebase Group Ltd) + GBP Price IDs & Webhook (Billing — High)
- **Current state (2026-12-08):**
  - App code is now updated to the canonical **GBP (£)** ladder (`Free £0`, `Monthly Flex £24/mo`, `3-Month Exam Pass £59 / 90d`, `6-Month Complete Pass £99 / 180d`) in `config/subscription.ts` with `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_PASS_3M`, and `STRIPE_PRICE_PASS_6M` (plus inline GBP `price_data` fallback for Test Mode).
  - Vercel currently still holds TEST keys from InStay's shared account (`acct_1NhIPVIE0P1DhXlF`).
- **Action needed (see full ready-to-paste Stripe Agent Brief in [`docs/STRIPE_SETUP_BRIEF.md`](STRIPE_SETUP_BRIEF.md)):**
  1. Create a **separate Stripe account** for **DreamPath Learning** under **Onebase Group Ltd** (UK, GBP), enable **Stripe Adaptive Pricing** (0% merchant FX fee), and review UK VAT / EU Non-Union OSS / India OIDAR with your accountant.
  2. Hand the prompt in [`docs/STRIPE_SETUP_BRIEF.md`](STRIPE_SETUP_BRIEF.md) §4 to your Stripe-enabled agent to provision all 3 GBP Products/Prices, the `https://dreampathlearning.com/api/webhook` endpoint (4 events), and the Customer Billing Portal (first in Test Mode, then Live Mode).
  3. Paste the new account's `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, and non-secret `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_PASS_3M`, `STRIPE_PRICE_PASS_6M` into Vercel Environment Variables + local `.env`.

### `[ ]` 4. (Optional) Configure Upstash Redis for Distributed Rate Limiting (Production Hardening)
- **Context:** `T-07` upgraded `lib/rate-limit.ts` to support Upstash Redis REST API with automatic in-memory fallback.
- **Action needed:** When ready for multi-instance serverless rate limiting on Vercel, create a free Upstash Redis DB and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to Vercel.

### `[ ]` 5. Approve Final `/legal/refund` Copy & Confirm GBP Launch Prices (Legal / Product — Medium)
- **Context:** The app now uses unified **GBP (£)** pricing (`£0` Free / `£24/mo` Monthly Flex / `£59` 3-Month Exam Pass / `£99` 6-Month Complete Pass) matching `/legal/terms` (GBP inc. VAT), and `/credits` is hidden from the v1 sidebar (reserved for Phase 2 add-ons).
- **Action needed:**
  1. Review and approve final legal wording for `/legal/refund` (currently marked **"Draft — Pending Owner Review"**) and update company entity name in `/legal/terms` & `/legal/refund` if switching from Dreampath Ltd to **Onebase Group Ltd**.
  2. Confirm you are happy with the £24 / £59 / £99 launch prices before running the Stripe Agent Brief in Live Mode.

### `[ ]` 6. Configure Clerk Development Keys for Vercel Preview Deployments (Deployment / Auth — Medium)
- **Context:** Vercel Preview deployments (`*.vercel.app`) currently fail Clerk sign-in because the Vercel **Preview** environment inherits the production `pk_live_...` key, which Clerk locks strictly to `dreampathlearning.com`.
- **Action needed:**
  1. In [Vercel Project Settings → Environment Variables](https://vercel.com/baserabtinternetcs-projects/dreampath-lms-platform/settings/environment-variables), scope `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_test_...`) and `CLERK_SECRET_KEY` (`sk_test_...`) for the **Preview** environment to your Clerk development instance keys (keeping `pk_live_...` / `sk_live_...` scoped to **Production** only).
  2. Redeploy a Preview build and verify Clerk sign-in works on `*.vercel.app`.
