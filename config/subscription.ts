// config/subscription.ts

export type BillingMode = "free" | "subscription" | "payment";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  price: number; // GBP (£)
  currency: "GBP";
  billingLabel: string;
  mode: BillingMode;
  durationDays: number | null; // null for free or rolling monthly subscription
  popular?: boolean;
  ctaLabel: string;
  features: string[];
  stripePriceId: string | null;
}

export const PLANS = {
  FREE: {
    id: "FREE",
    name: "Free",
    tagline: "Try DreamPath before you commit",
    price: 0,
    currency: "GBP",
    billingLabel: "forever",
    mode: "free",
    durationDays: null,
    ctaLabel: "Start Free",
    features: [
      "Free sample tests across playable OET skills",
      "Nursing: 1 Reading A, 1 Reading B&C, 1 Listening & 1 Writing",
      "Medicine: 1 Reading A & 1 Listening sample",
      "Instant automated scoring & answer review — no card required",
    ],
    stripePriceId: null as string | null,
  },
  MONTHLY: {
    id: "MONTHLY",
    name: "Monthly Flex",
    tagline: "Ideal for 4-week sprints & resits",
    price: 24,
    currency: "GBP",
    billingLabel: "/month",
    mode: "subscription",
    durationDays: null,
    ctaLabel: "Start Monthly Flex",
    features: [
      "Unlimited access to all 50+ OET practice courses",
      "All Reading Part A, Reading B&C, Listening & Writing mocks",
      "Full answer review & performance analytics",
      "Cancel anytime — no long-term lock-in",
    ],
    stripePriceId:
      process.env.STRIPE_PRICE_MONTHLY?.trim() ||
      process.env.STRIPE_PRICE_BASIC?.trim() ||
      null,
  },
  PASS_3M: {
    id: "PASS_3M",
    name: "3-Month Exam Pass",
    tagline: "Built for the standard 60–90 day OET window",
    price: 59,
    currency: "GBP",
    billingLabel: "one-time · 90 days",
    mode: "payment",
    durationDays: 90,
    popular: true,
    ctaLabel: "Get 3-Month Pass",
    features: [
      "Full 90-day unlimited access to all 59 playable OET courses",
      "One-time payment — zero auto-renewal",
      "Save 18% vs 3 months of Monthly Flex (£19.67/mo)",
      "All Reading Part A, Reading B&C, Listening & Writing mocks",
      "Instant scoring, progress tracking & full review mode",
    ],
    stripePriceId:
      process.env.STRIPE_PRICE_PASS_3M?.trim() ||
      process.env.STRIPE_PRICE_PRO?.trim() ||
      null,
  },
  PASS_6M: {
    id: "PASS_6M",
    name: "6-Month Complete Pass",
    tagline: "Best value for thorough preparation",
    price: 99,
    currency: "GBP",
    billingLabel: "one-time · 180 days",
    mode: "payment",
    durationDays: 180,
    ctaLabel: "Get 6-Month Pass",
    features: [
      "Full 180-day unlimited access to all 59 playable OET courses",
      "One-time payment — zero auto-renewal",
      "Save 31% vs Monthly Flex (£16.50/mo)",
      "All Reading Part A, Reading B&C, Listening & Writing mocks",
      "Instant scoring, progress tracking & full review mode — plus all new OET courses added during your pass",
    ],
    stripePriceId:
      process.env.STRIPE_PRICE_PASS_6M?.trim() ||
      process.env.STRIPE_PRICE_PREMIUM?.trim() ||
      null,
  },
} as const;

export type PlanId = keyof typeof PLANS;

export const PLAN_LIST: PlanDefinition[] = [
  PLANS.FREE,
  PLANS.MONTHLY,
  PLANS.PASS_3M,
  PLANS.PASS_6M,
] as unknown as PlanDefinition[];

/**
 * Paid plan IDs recognized across current (MONTHLY / PASS_3M / PASS_6M)
 * and legacy (BASIC / PRO / PREMIUM) Subscription rows.
 */
export const PAID_PLAN_IDS = new Set<string>([
  "MONTHLY",
  "PASS_3M",
  "PASS_6M",
  "BASIC",
  "PRO",
  "PREMIUM",
]);
