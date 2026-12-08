# DreamPath Learning — Pricing Strategy & Stripe Setup Brief (`docs/STRIPE_SETUP_BRIEF.md`)

**Prepared:** 2026-12-08  
**Entity:** Onebase Group Ltd (UK, GBP base currency)  
**Production Domain:** `https://dreampathlearning.com`

---

## 1. Competitor Pricing Benchmark Summary

| Provider | Currency | Billing Model | Entry / Self-Study | Mid / Popular | High / 1:1 Tutor |
|---|---|---|---|---|---|
| **Official OET Ready** | AUD | One-time | AU$39.99 (~£21) | — | — *(Exam fee: AU$587 / ~£305)* |
| **PrepEx.ai** *(OET AI)* | USD | Subscription | $9.99/wk · $19.99/mo (~£16) | $39.99 / 3 mo (~£32) | — |
| **SLC** *(UK — Closest GBP Anchor)* | **GBP** | Sub / 3-mo Pass | **£29 / month** | **£75 / 3 months** (£25/mo) | £249 / 3 mo (w/ 10× 1:1s) |
| **Benchmark** *(High-volume mocks)* | USD | Fixed Pass + À La Carte | $79 / 3 mo (~£62, 20 mocks) | $99 / 4 mo (~£78) | $199–$219 / 9 mo; $5–$10/letter |
| **E2 Test Prep** | USD | Fixed Pass (90–365d) | $69–$89 / 90d (~£55–£70) | $169–$269 / 180–270d | $359–$379 / 365d |
| **Swoosh English** | USD | Package / 3-part split | ~$99 Accelerator | ~$189–$279 Deluxe/Premium | ~$359+ VIP; $40/speaking mock |
| **OET Online** | AUD | Fixed Pass (1–12m) | AU$125 (2m) / AU$175 (1m) | AU$345 (4m) | AU$495–$975 (8–12m) |

### DreamPath Reality & Unit Economics (From Live DB & Code Audit)
- **Live catalog:** **63 published courses** (`1,321` questions).
  - **Nursing:** **54 playable courses** (21 Reading Part A, 19 Reading B&C, 5 Listening, 7 Writing, 2 playable Speaking; 1 Speaking course has 0 chapters).
  - **Medicine:** **26 playable courses** (21 shared Reading A + 5 Medicine Listening; Medicine Reading B&C, Writing, and Speaking are currently 0-question stubs — hide or populate before marketing paid Medicine plans).
- **OpenAI COGS:** Today `<£0.01/user/month`; even after wiring full voice Speaking AI (`whisper-1` + `gpt-4o-mini` + `tts-1`), typical active user COGS is **~£0.75/month** (heavy cramming ~£3/month) → **85–92% gross margin** at £19–£24/mo.
- **Code readiness:** Credit deductions are currently **0% wired** across the app, while `Subscription` + `Course.planTier` gating and Stripe webhook/portal infrastructure are already built.

---

## 2. Recommended Pricing Model (GBP Base + Stripe Adaptive Pricing)

Drop the confusing dual Credits + Subscriptions split for launch. Use **one clean GBP (£) ladder** combining a rolling monthly option (for short-term resitters) with **non-renewing Exam Passes** (matching the 4–12 week NMC/GMC prep window without recurring-billing anxiety):

| Tier | Price (GBP) | Stripe Billing Mode | Access Duration | What's Included |
|---|---:|---|---|---|
| **Free** | **£0** | None (default) | Unlimited | **1 free full sample test per skill** (4 courses total: 1 Reading A, 1 Reading B&C, 1 Listening, 1 Writing) |
| **Monthly Flex** | **£24 / month** | `recurring` (`month`) | Active subscription (cancel anytime) | Unlimited access to all OET courses, instant scoring, progress analytics & full answer review |
| **3-Month Exam Pass** *(Most Popular)* | **£59 one-time** *(£19.67/mo equiv., saves 18%)* | `one_time` | **90 days** (no auto-renewal) | Everything in Monthly Flex for 90 days — undercuts UK anchor **SLC (£75/3mo)** and **Benchmark (~£62/3mo)** |
| **6-Month Complete Pass** | **£99 one-time** *(£16.50/mo equiv., saves 31%)* | `one_time` | **180 days** (no auto-renewal) | Everything in Monthly Flex for 180 days |

- **Currency:** Base prices in **GBP (£)** + enable **Stripe Adaptive Pricing** (**0% merchant FX fee**) so global candidates (India, Nigeria, Philippines, Ghana, Australia, Ireland) see and pay in their local currency while Onebase Group Ltd settles cleanly in GBP.
- **Future add-ons (Phase 2):** Keep Credits hidden for v1; re-enable only if launching human tutor writing/speaking corrections (e.g., £5/letter or £19/5 letters) or B2B institutional seats (~£15/student/mo for NHS trusts / recruitment agencies).
- **UK & Global VAT Note (confirm with UK accountant):**
  - UK VAT threshold is **£90,000** rolling 12-month **UK** taxable turnover (for-profit Ltd digital LMS is standard-rated 20% UK VAT once registered; non-UK B2C digital sales do not count toward the UK threshold).
  - Watch-out for zero-threshold B2C digital tax jurisdictions (**EU/Ireland Non-Union OSS** and **India OIDAR 18% IGST**) — enable **Stripe Tax** (`0.5%`/tx) to track thresholds, or consider a Merchant of Record (Paddle/LemonSqueezy) if non-UK B2C volume scales rapidly.

---

## 3. Owner Prerequisite (5 Minutes — Must Be Done by Human for UK KYC)

Because `acct_1NhIPVIE0P1DhXlF` belongs to **InStay** (`base44.app` webhooks, `$99/$249/$499` InStay plans), create a **separate Stripe account** for DreamPath:
1. Log into Stripe Dashboard → top-left account switcher → **+ Create account**.
2. Name it **DreamPath Learning** under **Onebase Group Ltd** (Country: **United Kingdom**, Default Currency: **GBP**).
3. Complete UK KYC & bank payout setup for Live Mode (you can run Test Mode immediately while Live KYC finishes).
4. In **Settings → Payments → Adaptive Pricing**, turn **Adaptive Pricing ON** (free for merchant; localizes checkout for 150+ countries).
5. In **Settings → Branding**, set statement descriptor to `DREAMPATH LEARNING` and support email to `support@dreampathlearning.com`.

---

## 4. Copy-Paste Instructions for a Stripe-Enabled AI Agent

### Restricted Key Minimum Permissions
Create a Restricted Key (`rk_test_...` for Sandbox `acct_1UjzPlBZawp586WA`, later `rk_live_...` for Live `acct_1UkLJ2BDUL3crMUh`) with:
- **Products:** Write
- **Prices:** Write
- **Webhook Endpoints:** Write
- **Customer Portal (`Billing Portal`):** Write
- *(Optional)* **Account (Core):** Read (to verify the target account ID before creating objects)

> **Sandbox → Live promotion:** Sandbox products/prices/webhooks do **not** copy automatically to Live (`acct_1UkLJ2BDUL3crMUh`). Once Live is activated, re-run the exact same idempotent prompt below using a Live Restricted Key (`rk_live_...`) and swap the resulting Live Price IDs + `whsec_...` + `STRIPE_API_KEY` into Vercel Production.

### Prompt for Stripe-Enabled Agent (Sandbox `acct_1UjzPlBZawp586WA` first; repeat in Live `acct_1UkLJ2BDUL3crMUh`)

```text
You are configuring Stripe for DreamPath Learning (https://dreampathlearning.com, Onebase Group Ltd, UK, GBP).
Target Sandbox Account: acct_1UjzPlBZawp586WA (Target Live Account later: acct_1UkLJ2BDUL3crMUh).
Confirm you are NOT connected to acct_1NhIPVIE0P1DhXlF (InStay). Stop immediately if the account ID is acct_1NhIPVIE0P1DhXlF.

Perform the following setup idempotently (check for existing products/prices/webhooks by lookup_key / metadata / URL before creating duplicates):

1. CREATE PRODUCTS & VAT-INCLUSIVE GBP PRICES (tax_code: txcd_10000000 = Electronically Supplied Services):
   a) Product: "DreamPath Monthly Flex"
      - description: "Unlimited access to all playable DreamPath OET courses (Reading A, Reading B&C, Listening & Writing). Cancel anytime."
      - tax_code: "txcd_10000000"
      - metadata: { "app": "dreampath", "planId": "MONTHLY", "accessType": "subscription" }
      - Price: 2400 pence (£24.00 GBP), tax_behavior: "inclusive", recurring interval: "month", lookup_key: "dreampath_monthly_gbp"
      - Price metadata: { "planId": "MONTHLY" }

   b) Product: "DreamPath 3-Month Exam Pass"
      - description: "90 days of unlimited access to all playable DreamPath OET courses. One-time payment, no auto-renewal."
      - tax_code: "txcd_10000000"
      - metadata: { "app": "dreampath", "planId": "PASS_3M", "accessType": "pass", "durationDays": "90" }
      - Price: 5900 pence (£59.00 GBP), tax_behavior: "inclusive", one-time (not recurring), lookup_key: "dreampath_pass_3m_gbp"
      - Price metadata: { "planId": "PASS_3M", "durationDays": "90" }

   c) Product: "DreamPath 6-Month Complete Pass"
      - description: "180 days of unlimited access to all playable DreamPath OET courses. One-time payment, no auto-renewal."
      - tax_code: "txcd_10000000"
      - metadata: { "app": "dreampath", "planId": "PASS_6M", "accessType": "pass", "durationDays": "180" }
      - Price: 9900 pence (£99.00 GBP), tax_behavior: "inclusive", one-time (not recurring), lookup_key: "dreampath_pass_6m_gbp"
      - Price metadata: { "planId": "PASS_6M", "durationDays": "180" }

2. CREATE WEBHOOK ENDPOINT:
   - URL: https://dreampathlearning.com/api/webhook
   - Description: "DreamPath Learning Webhook"
   - Enabled events (exact 6 events):
     - checkout.session.completed
     - customer.subscription.created
     - customer.subscription.updated
     - customer.subscription.deleted
     - invoice.payment_failed
     - charge.refunded
   - Capture the generated signing secret (whsec_...) ONCE and hand it privately to the owner for Vercel env entry (never commit to git).

3. CONFIGURE CUSTOMER BILLING PORTAL (billing_portal.configurations):
   - business_profile.headline: "Manage your DreamPath Learning subscription and invoices"
   - business_profile.privacy_policy_url: "https://dreampathlearning.com/legal/privacy-policy"
   - business_profile.terms_of_service_url: "https://dreampathlearning.com/legal/terms"
   - features.invoice_history.enabled: true
   - features.payment_method_update.enabled: true
   - features.subscription_cancel.enabled: true (mode: "at_period_end")
   - default_return_url: "https://dreampathlearning.com/subscription"

4. DASHBOARD CHECKLIST (Verify or remind owner):
   - Settings -> Checkout & Payment Links -> Public details: set Terms of Service URL = https://dreampathlearning.com/legal/terms (REQUIRED so Checkout Sessions with consent_collection.terms_of_service="required" succeed!).
   - Settings -> Payments -> Adaptive Pricing: confirm ON.

5. OUTPUT SUMMARY FOR THE DREAMPATH CODEBASE AGENT (non-secret IDs only):
   - Stripe Account ID & Mode (Sandbox vs Live)
   - STRIPE_PRICE_MONTHLY=price_...
   - STRIPE_PRICE_PASS_3M=price_...
   - STRIPE_PRICE_PASS_6M=price_...
   - Webhook Endpoint ID & URL confirmation (all 6 events enabled)
   - Billing Portal Configuration ID & Terms URL confirmation
```

---

## 5. Next Code Changes Once Owner Approves This Model

Once you confirm the tiers/prices above (and provide the non-secret `price_...` IDs from step 4):
1. Update `config/subscription.ts` + wire `/subscription` (`pricing-cards.tsx`) directly to live Stripe Checkout (`mode: "subscription"` for Monthly Flex, `mode: "payment"` for 3-Month / 6-Month Passes with `durationDays` metadata).
2. Update `app/api/webhook/route.ts` to grant 90-day / 180-day `Subscription` access (`status: "active"`, `currentPeriodEnd = now + durationDays`) on one-time Exam Pass `checkout.session.completed`.
3. Enforce unified access gating via `Course.planTier` across `actions/get-courses.ts`, `courses/[courseId]/page.tsx`, and `chapters/[chapterId]/page.tsx` (1 free sample course per skill; paid unlocks all), hide `/credits` from the sidebar for v1, and switch currency formatting (`lib/format.ts`) to **GBP (`£`)**.
4. Align `/legal/terms` and finalize `/legal/refund` (removing the draft banner once you approve the copy).
5. Hide or populate the 3 empty 0-question Medicine stub courses + the 1 empty 0-chapter Nursing Speaking course before marketing paid plans.
