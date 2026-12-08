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

### `[ ]` 3. Stripe Setup: Test Webhook + Credit Pack Price IDs + Separate Live Account Before Launch (Billing — High)
- **Current state (verified 2026-12-08):**
  - Vercel (`Production`, `Preview`, `Development`) and local `.env` currently use **TEST keys** (`STRIPE_API_KEY=sk_test_...`) from shared account **`acct_1NhIPVIE0P1DhXlF`** (GB / `gbp`), which also holds InStay monthly plans (`$99`/`$249`/`$499`).
  - `STRIPE_PRICE_BASIC` / `STRIPE_PRICE_PRO` / `STRIPE_PRICE_PREMIUM` in `config/subscription.ts` are for **monthly subscriptions** (keep unset until pricing model & currency are decided in item #5).
  - Credit packs already use **`STRIPE_PRICE_CREDITS_BASIC` / `STRIPE_PRICE_CREDITS_STANDARD` / `STRIPE_PRICE_CREDITS_PREMIUM`** in `lib/credit-service.ts`.
  - **Missing webhook:** `acct_1NhIPVIE0P1DhXlF` has no webhook pointing to `dreampathlearning.com` (only `base44.app` and legacy `learning.oasisdreampath.co.uk/webhook`).
- **Action needed (Test Mode — for testing `/credits` now):**
  1. Add test Credit Pack Price IDs to Vercel + `.env`:
     - `STRIPE_PRICE_CREDITS_BASIC=price_1QiUsaIE0P1DhXlFiwn1W3KL` (`$29.99`, 1,000 credits)
     - `STRIPE_PRICE_CREDITS_STANDARD=price_1QiUwnIE0P1DhXlF4vgoAMwh` (`$79.99`, 3,000 credits)
     - `STRIPE_PRICE_CREDITS_PREMIUM=price_1QiUyEIE0P1DhXlFLKmE2P85` (`$119.99`, 5,000 credits)
  2. In Stripe Test Mode (`acct_1NhIPVIE0P1DhXlF`), add webhook endpoint **`https://dreampathlearning.com/api/webhook`** listening to:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
  3. Update `STRIPE_WEBHOOK_SECRET` in Vercel + `.env` to the new endpoint's `whsec_...` signing secret.
- **Action needed (Before Public Launch — Separate Live Stripe Account):**
  1. Create a **separate live Stripe account** dedicated to DreamPath under the chosen company (likely **Onebase Group Ltd**) so DreamPath is isolated from InStay (`acct_1NhIPVIE0P1DhXlF`).
  2. Create live Prices (credit packs and/or subscriptions in the chosen currency), configure the live webhook (`https://dreampathlearning.com/api/webhook`), and swap Vercel Production to the new account's `STRIPE_API_KEY` (`sk_live_...`), `STRIPE_WEBHOOK_SECRET`, and live `STRIPE_PRICE_*` IDs.

### `[ ]` 4. (Optional) Configure Upstash Redis for Distributed Rate Limiting (Production Hardening)
- **Context:** `T-07` upgraded `lib/rate-limit.ts` to support Upstash Redis REST API with automatic in-memory fallback.
- **Action needed:** When ready for multi-instance serverless rate limiting on Vercel, create a free Upstash Redis DB and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to Vercel.

### `[ ]` 5. Pricing & Currency Consistency + Review Draft Refund Policy (Product / Legal — High)
- **Context:** Several pricing, currency, and expiry inconsistencies exist across the app for UK-registered **Dreampath Ltd** (Company Number: `15237404`):
  - **Currency mismatch:** `/legal/terms` specifies **GBP (inc. VAT)**, whereas `/credits` displays USD (`$29.99` / `$79.99` / `$119.99`), `/subscription` hardcodes USD (`$0` / `$99` / `$269` / `Custom`) with unwired buttons, and `config/subscription.ts` defines USD (`$0` / `$20` / `$30` / `$45`).
  - **Credit expiry mismatch:** `/credits` states **30 / 60 / 90-day** credit expiry, while `/legal/terms` states unused credits expire after **12 months**.
  - **Draft Refund Policy:** `/legal/refund` is currently published with a **"Draft — Pending Owner Review"** notice reflecting only the existing FAQ wording.
- **Action needed:**
  1. Confirm the canonical currency (GBP vs USD), subscription tier prices, credit pack prices, and credit expiry policy so UI pages, `config/subscription.ts`, Stripe Prices, and `/legal/terms` all align.
  2. Review and approve final legal wording for `/legal/refund`, then remove the draft banner.

### `[ ]` 6. Configure Clerk Development Keys for Vercel Preview Deployments (Deployment / Auth — Medium)
- **Context:** Vercel Preview deployments (`*.vercel.app`) currently fail Clerk sign-in because the Vercel **Preview** environment inherits the production `pk_live_...` key, which Clerk locks strictly to `dreampathlearning.com`.
- **Action needed:**
  1. In [Vercel Project Settings → Environment Variables](https://vercel.com/baserabtinternetcs-projects/dreampath-lms-platform/settings/environment-variables), scope `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_test_...`) and `CLERK_SECRET_KEY` (`sk_test_...`) for the **Preview** environment to your Clerk development instance keys (keeping `pk_live_...` / `sk_live_...` scoped to **Production** only).
  2. Redeploy a Preview build and verify Clerk sign-in works on `*.vercel.app`.
