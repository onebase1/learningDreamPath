import assert from "node:assert/strict";
import test from "node:test";
import {
  computeExtendedPassEnd,
  evaluatePlanSelection,
  formatBillingDate,
  resolvePassPlanId,
  shouldIgnoreSubscriptionWebhookEvent,
  type BillingAccessSnapshot,
} from "../../lib/billing-rules";

const NOW = new Date("2026-12-08T12:00:00.000Z");
const MARCH_8_2027 = new Date("2027-03-08T12:00:00.000Z"); // +90 days from NOW
const JAN_7_2027 = new Date("2027-01-07T12:00:00.000Z"); // +30 days from NOW
const PAST_DATE = new Date("2026-10-01T12:00:00.000Z");

const FREE_USER: BillingAccessSnapshot = {
  hasPaidAccess: false,
  planId: "FREE",
  isRecurring: false,
  currentPeriodEnd: null,
};

const ACTIVE_PASS_3M: BillingAccessSnapshot = {
  hasPaidAccess: true,
  planId: "PASS_3M",
  isRecurring: false,
  currentPeriodEnd: MARCH_8_2027,
  cancelAtPeriodEnd: true,
};

const ACTIVE_MONTHLY: BillingAccessSnapshot = {
  hasPaidAccess: true,
  planId: "MONTHLY",
  isRecurring: true,
  currentPeriodEnd: JAN_7_2027,
  cancelAtPeriodEnd: false,
};

test("computeExtendedPassEnd stacks onto future currentPeriodEnd without losing days", () => {
  const extended = computeExtendedPassEnd(MARCH_8_2027, 180, NOW);
  const expected = new Date(MARCH_8_2027.getTime() + 180 * 24 * 60 * 60 * 1000);
  assert.equal(extended.toISOString(), expected.toISOString());
  assert.equal(formatBillingDate(extended), "4 Sept 2027");
});

test("computeExtendedPassEnd uses now when currentPeriodEnd is expired or null", () => {
  const fromExpired = computeExtendedPassEnd(PAST_DATE, 90, NOW);
  const fromNull = computeExtendedPassEnd(null, 90, NOW);
  assert.equal(fromExpired.toISOString(), MARCH_8_2027.toISOString());
  assert.equal(fromNull.toISOString(), MARCH_8_2027.toISOString());
});

test("resolvePassPlanId preserves PASS_6M if active PASS_6M adds PASS_3M", () => {
  assert.equal(resolvePassPlanId("PASS_6M", MARCH_8_2027, "PASS_3M", NOW), "PASS_6M");
  assert.equal(resolvePassPlanId("PASS_3M", MARCH_8_2027, "PASS_6M", NOW), "PASS_6M");
  assert.equal(resolvePassPlanId("PASS_6M", PAST_DATE, "PASS_3M", NOW), "PASS_3M");
});

test("Free user can start Monthly Flex, 3-Month Pass, or 6-Month Pass", () => {
  const monthly = evaluatePlanSelection(FREE_USER, "MONTHLY", NOW);
  const pass3m = evaluatePlanSelection(FREE_USER, "PASS_3M", NOW);
  const pass6m = evaluatePlanSelection(FREE_USER, "PASS_6M", NOW);
  const free = evaluatePlanSelection(FREE_USER, "FREE", NOW);

  assert.equal(monthly.allowed, true);
  assert.equal(monthly.action, "start");
  assert.equal(monthly.ctaLabel, "Start Monthly Flex");

  assert.equal(pass3m.allowed, true);
  assert.equal(pass3m.action, "start");
  assert.equal(pass3m.ctaLabel, "Get 3-Month Pass");

  assert.equal(pass6m.allowed, true);
  assert.equal(pass6m.action, "start");
  assert.equal(pass6m.ctaLabel, "Get 6-Month Pass");

  assert.equal(free.action, "noop_already_free");
  assert.equal(free.ctaLabel, "Current Plan");
});

test("Active PASS_3M -> PASS_6M and PASS_3M -> PASS_3M both EXTEND from current end date", () => {
  const ext6 = evaluatePlanSelection(ACTIVE_PASS_3M, "PASS_6M", NOW);
  assert.equal(ext6.allowed, true);
  assert.equal(ext6.action, "extend_pass");
  assert.equal(ext6.ctaLabel, "Extend with 6-Month Pass");
  assert.equal(formatBillingDate(ext6.projectedEnd), "4 Sept 2027");
  assert.match(ext6.helperNote ?? "", /Adds 180 days after 8 Mar 2027/);

  const ext3 = evaluatePlanSelection(ACTIVE_PASS_3M, "PASS_3M", NOW);
  assert.equal(ext3.allowed, true);
  assert.equal(ext3.action, "extend_pass");
  assert.equal(ext3.ctaLabel, "Extend with 3-Month Pass");
  assert.equal(formatBillingDate(ext3.projectedEnd), "6 Jun 2027");
});

test("Active PASS_3M -> MONTHLY is BLOCKED (HTTP 409) to prevent double billing", () => {
  const res = evaluatePlanSelection(ACTIVE_PASS_3M, "MONTHLY", NOW);
  assert.equal(res.allowed, false);
  assert.equal(res.action, "blocked_pass_to_monthly");
  assert.equal(res.httpStatus, 409);
  assert.match(res.message ?? "", /8 Mar 2027/);
  assert.equal(res.ctaLabel, "Access Active Until 8 Mar 2027");
});

test("Active PASS_3M -> FREE is BLOCKED (HTTP 400) so paid passes cannot be wiped early", () => {
  const res = evaluatePlanSelection(ACTIVE_PASS_3M, "FREE", NOW);
  assert.equal(res.allowed, false);
  assert.equal(res.action, "blocked_pass_to_free");
  assert.equal(res.httpStatus, 400);
  assert.equal(res.ctaLabel, "Included in Pass");
});

test("Active MONTHLY -> MONTHLY is BLOCKED (HTTP 409) and MONTHLY -> PASS switches & stacks", () => {
  const sameMonthly = evaluatePlanSelection(ACTIVE_MONTHLY, "MONTHLY", NOW);
  assert.equal(sameMonthly.allowed, false);
  assert.equal(sameMonthly.action, "blocked_already_monthly");
  assert.equal(sameMonthly.httpStatus, 409);
  assert.equal(sameMonthly.ctaLabel, "Current Plan");

  const toPass3 = evaluatePlanSelection(ACTIVE_MONTHLY, "PASS_3M", NOW);
  assert.equal(toPass3.allowed, true);
  assert.equal(toPass3.action, "switch_to_pass");
  assert.equal(toPass3.ctaLabel, "Switch to 3-Month Pass");
  assert.equal(formatBillingDate(toPass3.projectedEnd), "7 Apr 2027");
  assert.match(
    toPass3.helperNote ?? "",
    /Stops Monthly Flex renewal on 7 Jan 2027 and adds 90 days/
  );

  const toFree = evaluatePlanSelection(ACTIVE_MONTHLY, "FREE", NOW);
  assert.equal(toFree.allowed, true);
  assert.equal(toFree.action, "cancel_recurring");
  assert.equal(toFree.ctaLabel, "Manage Billing");
});

test("shouldIgnoreSubscriptionWebhookEvent prevents old recurring sub webhooks from clobbering active Exam Pass", () => {
  const passRow = {
    stripeSubscriptionId: "pass:cs_test_abc123",
    currentPeriodEnd: MARCH_8_2027,
  };

  // Immediately after setting cancel_at_period_end=true on old Monthly sub, Stripe fires updated
  assert.equal(
    shouldIgnoreSubscriptionWebhookEvent(
      passRow,
      "customer.subscription.updated",
      { id: "sub_old_monthly", status: "active", cancel_at_period_end: true },
      NOW
    ),
    true
  );

  // At period end, Stripe fires deleted for old Monthly sub
  assert.equal(
    shouldIgnoreSubscriptionWebhookEvent(
      passRow,
      "customer.subscription.deleted",
      { id: "sub_old_monthly", status: "canceled", cancel_at_period_end: true },
      NOW
    ),
    true
  );

  // Legitimate deletion of a user's currently active recurring subscription MUST still be processed
  const monthlyRow = {
    stripeSubscriptionId: "sub_active_monthly",
    currentPeriodEnd: JAN_7_2027,
  };
  assert.equal(
    shouldIgnoreSubscriptionWebhookEvent(
      monthlyRow,
      "customer.subscription.deleted",
      { id: "sub_active_monthly", status: "canceled", cancel_at_period_end: true },
      NOW
    ),
    false
  );

  // Normal renewal update on active recurring subscription MUST still be processed
  assert.equal(
    shouldIgnoreSubscriptionWebhookEvent(
      monthlyRow,
      "customer.subscription.updated",
      { id: "sub_active_monthly", status: "active", cancel_at_period_end: false },
      NOW
    ),
    false
  );
});
