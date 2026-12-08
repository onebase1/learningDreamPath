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
  - **Sandbox `acct_1UjzPlBZawp586WA` CONFIGURED & SYNCED TO VERCEL:**
    - `STRIPE_PRICE_MONTHLY=price_1UkLcaBZawp586WA5gvHWH2m` (`£24/mo`, VAT-inclusive, `prod_VltOdmXkEXgLRK`)
    - `STRIPE_PRICE_PASS_3M=price_1UkLdsBZawp586WAv0cgtD75` (`£59` one-off, VAT-inclusive, `prod_VltPrcmgREFXAl`)
    - `STRIPE_PRICE_PASS_6M=price_1UkLeGBZawp586WAybEkNyuN` (`£99` one-off, VAT-inclusive, `prod_VltQPdQOX6QyH7`)
    - Webhook `we_1UkLgcBZawp586WA9FYqwDLW` (all 6 events, API `2026-11-18.endive`), Billing Portal `bpc_1UkLiVBZawp586WARtGKMGGy`, Adaptive Pricing ON.
    - Stripe SDK upgraded to `v23.2.0` (matches `2026-11-18.endive`), `consent_collection` gated behind `STRIPE_REQUIRE_TOS_CONSENT="true"` (OFF in Sandbox), and explicit UK CCR 2013 digital-access consent collected & stored on `/subscription` before Checkout.
  - **Live `acct_1UkLJ2BDUL3crMUh`:** Not yet activated.
- **Action needed before Live launch:**
  1. **Set up `support@dreampathlearning.com` mailbox / MX records (HIGH):** DNS check (`2026-12-08`) confirmed `dreampathlearning.com` currently has **NO MX records** on Hostinger DNS (`ns1.dns-parking.com`), so `support@dreampathlearning.com` cannot receive mail yet. Configure MX + mailbox/forwarding before adding it to Live Stripe Public Details. *(Note: `"Priority email support & early access to Speaking"` was removed from the 6-Month Pass card on 2026-12-08 so pricing only promises live features; once the mailbox & Speaking launch, optional `PASS_6M` perks can be gated cleanly via `access.planId === "PASS_6M"`.)*
  2. Once Live `acct_1UkLJ2BDUL3crMUh` is activated: re-run [`docs/STRIPE_SETUP_BRIEF.md`](STRIPE_SETUP_BRIEF.md) §4 in Live Mode, set Terms/Privacy URLs & `support@dreampathlearning.com` in Live Public Details, swap Vercel Production to Live `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, Live `STRIPE_PRICE_{MONTHLY,PASS_3M,PASS_6M}`, and set `STRIPE_REQUIRE_TOS_CONSENT=true` in Vercel Production.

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
