"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { CheckCircle, Loader2, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PLAN_LIST, type PlanId } from "@/config/subscription";
import {
  evaluatePlanSelection,
  formatBillingDate,
  type BillingAccessSnapshot,
} from "@/lib/billing-rules";

interface UserSubscriptionState {
  planId: string;
  hasPaidAccess: boolean;
  status: string;
  currentPeriodEnd: string | null;
  isRecurring: boolean;
  cancelAtPeriodEnd: boolean;
}

const DIGITAL_CONSENT_VERSION = "2026-12-08-v1";

export function PricingSection() {
  const { isSignedIn } = useAuth();
  const router = useRouter();

  const [subscription, setSubscription] =
    useState<UserSubscriptionState | null>(null);
  const [loadingPlanId, setLoadingPlanId] = useState<PlanId | null>(null);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [digitalConsentAccepted, setDigitalConsentAccepted] = useState(false);
  const [consentHighlight, setConsentHighlight] = useState(false);

  useEffect(() => {
    if (!isSignedIn) {
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/user-subscription");
        if (!res.ok) {
          throw new Error("Failed to load subscription");
        }
        const data: UserSubscriptionState = await res.json();
        if (!cancelled) {
          setSubscription(data);
        }
      } catch {
        if (!cancelled) {
          setSubscription(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isSignedIn]);

  const currentAccess = isSignedIn ? subscription : null;
  const activePlanId = currentAccess?.planId?.toUpperCase() ?? "FREE";
  const hasPaidAccess = Boolean(currentAccess?.hasPaidAccess);
  const isRecurring = Boolean(currentAccess?.isRecurring);
  const cancelAtPeriodEnd = Boolean(currentAccess?.cancelAtPeriodEnd);
  const currentPeriodEndDate = currentAccess?.currentPeriodEnd
    ? new Date(currentAccess.currentPeriodEnd)
    : null;
  const formattedPeriodEnd = formatBillingDate(currentPeriodEndDate);

  const accessSnapshot: BillingAccessSnapshot = {
    hasPaidAccess,
    planId: activePlanId,
    isRecurring,
    currentPeriodEnd: currentPeriodEndDate,
    cancelAtPeriodEnd,
  };

  const openBillingPortal = async (triggerPlanId?: PlanId) => {
    if (triggerPlanId) {
      setLoadingPlanId(triggerPlanId);
    } else {
      setIsOpeningPortal(true);
    }

    try {
      const res = await fetch("/api/subscription/portal", {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.url) {
        toast.error(
          data?.error || "Unable to open billing portal. Please try again."
        );
        return;
      }

      window.location.assign(data.url);
    } catch {
      toast.error("Unable to open billing portal. Please try again.");
    } finally {
      if (triggerPlanId) {
        setLoadingPlanId(null);
      } else {
        setIsOpeningPortal(false);
      }
    }
  };

  const handleSelectPlan = async (planId: PlanId) => {
    if (!isSignedIn) {
      if (planId === "FREE") {
        router.push("/sign-up");
      } else {
        router.push("/sign-in?redirect_url=/subscription");
      }
      return;
    }

    if (planId === "FREE") {
      if (hasPaidAccess && isRecurring) {
        await openBillingPortal("FREE");
      } else if (hasPaidAccess) {
        const decision = evaluatePlanSelection(accessSnapshot, "FREE");
        toast(
          decision.message ||
            "Your Exam Pass does not auto-renew. You will return to Free automatically when your pass ends."
        );
      }
      return;
    }

    const decision = evaluatePlanSelection(accessSnapshot, planId);
    if (!decision.allowed) {
      toast.error(
        decision.message ||
          "This plan change is not available with your current plan."
      );
      return;
    }

    if (!digitalConsentAccepted) {
      setConsentHighlight(true);
      toast.error(
        "Please tick the immediate digital access & cancellation consent box below before continuing to checkout."
      );
      document
        .getElementById("digital-consent-box")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setLoadingPlanId(planId);
    try {
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          digitalConsentAccepted: true,
          consentVersion: DIGITAL_CONSENT_VERSION,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.url) {
        toast.error(
          data?.error || "Unable to start checkout. Please try again."
        );
        return;
      }

      window.location.assign(data.url);
    } catch {
      toast.error("Unable to start checkout. Please try again.");
    } finally {
      setLoadingPlanId(null);
    }
  };

  const isBusy = loadingPlanId !== null || isOpeningPortal;

  return (
    <section
      id="pricing"
      className="py-16 md:py-20 bg-gradient-to-tl from-indigo-950 to-black"
      data-testid="pricing-section"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-sm sm:text-base text-indigo-200/80">
            Prices in GBP (£). Local currency automatically supported at
            checkout. Compare against the £305 OET exam retake fee.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 lg:gap-8 items-stretch">
          {PLAN_LIST.map((plan) => {
            const isHighlighted = Boolean(plan.popular);
            const isCurrentPlan =
              Boolean(isSignedIn) &&
              activePlanId === plan.id &&
              (plan.id === "FREE" ? !hasPaidAccess : hasPaidAccess);
            const isPlanLoading = loadingPlanId === plan.id;

            const transition = isSignedIn
              ? evaluatePlanSelection(accessSnapshot, plan.id)
              : null;

            const buttonLabel = transition ? transition.ctaLabel : plan.ctaLabel;
            const isButtonDisabled =
              isBusy ||
              (transition
                ? !transition.allowed || transition.action === "noop_already_free"
                : false);

            const expiryNote =
              isCurrentPlan && plan.id !== "FREE" && formattedPeriodEnd
                ? isRecurring
                  ? cancelAtPeriodEnd
                    ? `Current Plan · Cancels on ${formattedPeriodEnd}`
                    : `Current Plan · Renews on ${formattedPeriodEnd}`
                  : `Current Plan · Active until ${formattedPeriodEnd}`
                : null;

            const transitionNote =
              transition?.helperNote && plan.id !== "FREE"
                ? transition.helperNote
                : null;

            return (
              <Card
                key={plan.id}
                data-testid={`plan-card-${plan.id.toLowerCase()}`}
                className={`relative flex flex-col p-6 sm:p-8 border transition-transform ${
                  isHighlighted
                    ? "bg-white text-indigo-950 border-indigo-300 shadow-2xl xl:scale-105 z-10"
                    : "bg-white/10 text-white border-white/15 backdrop-blur-sm"
                }`}
              >
                {isHighlighted && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow-md whitespace-nowrap">
                      <Sparkles className="h-3.5 w-3.5" />
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="mb-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl sm:text-2xl font-bold">{plan.name}</h3>
                    {isCurrentPlan && (
                      <span
                        data-testid={`current-plan-badge-${plan.id.toLowerCase()}`}
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                          isHighlighted
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                        }`}
                      >
                        Current Plan
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-sm mt-1 ${
                      isHighlighted ? "text-indigo-900/75" : "text-indigo-200/80"
                    }`}
                  >
                    {plan.tagline}
                  </p>
                </div>

                {/* Price */}
                <div className="mb-6">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-4xl font-bold tracking-tight">
                      £{plan.price}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        isHighlighted
                          ? "text-indigo-900/75"
                          : "text-indigo-200/80"
                      }`}
                    >
                      {plan.billingLabel}
                    </span>
                  </div>
                  {expiryNote && (
                    <p
                      className={`text-xs font-medium mt-2 ${
                        isHighlighted ? "text-indigo-700" : "text-indigo-200"
                      }`}
                    >
                      {expiryNote}
                    </p>
                  )}
                </div>

                {/* Feature List */}
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start text-sm leading-snug"
                    >
                      <CheckCircle
                        className={`h-5 w-5 mr-2.5 flex-shrink-0 mt-0.5 ${
                          isHighlighted ? "text-indigo-600" : "text-indigo-300"
                        }`}
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {transitionNote && (
                  <p
                    data-testid={`transition-note-${plan.id.toLowerCase()}`}
                    className={`text-xs mb-3 leading-relaxed ${
                      isHighlighted ? "text-indigo-700" : "text-indigo-200/90"
                    }`}
                  >
                    {transitionNote}
                  </p>
                )}

                {/* CTA Button */}
                <Button
                  type="button"
                  data-testid={`upgrade-${plan.id.toLowerCase()}`}
                  disabled={isButtonDisabled}
                  onClick={() => handleSelectPlan(plan.id)}
                  className={`w-full mt-auto font-semibold ${
                    isHighlighted
                      ? "bg-indigo-900 text-white hover:bg-indigo-800 disabled:bg-indigo-900/60"
                      : "bg-white text-indigo-950 hover:bg-indigo-50 disabled:bg-white/60"
                  }`}
                >
                  {isPlanLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Redirecting...
                    </>
                  ) : (
                    buttonLabel
                  )}
                </Button>
              </Card>
            );
          })}
        </div>

        {isSignedIn && (
          <div
            id="digital-consent-box"
            className={`mt-10 max-w-3xl mx-auto rounded-xl border p-4 sm:p-5 transition-colors ${
              consentHighlight && !digitalConsentAccepted
                ? "border-amber-400 bg-amber-500/15"
                : "border-white/15 bg-white/5"
            }`}
          >
            <label className="flex items-start gap-3 cursor-pointer text-sm text-indigo-100 leading-relaxed">
              <input
                type="checkbox"
                data-testid="digital-consent-checkbox"
                checked={digitalConsentAccepted}
                onChange={(e) => {
                  setDigitalConsentAccepted(e.target.checked);
                  if (e.target.checked) setConsentHighlight(false);
                }}
                className="mt-1 h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
              />
              <span>
                I agree to the{" "}
                <Link
                  href="/legal/terms"
                  target="_blank"
                  className="underline text-white hover:text-indigo-200"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href="/legal/refund"
                  target="_blank"
                  className="underline text-white hover:text-indigo-200"
                >
                  Refund Policy
                </Link>
                , request immediate digital access to DreamPath Learning, and
                acknowledge that for one-time Exam Passes I lose my 14-day
                statutory right to cancel once digital access begins.
              </span>
            </label>
          </div>
        )}

        {isSignedIn && hasPaidAccess && isRecurring && (
          <div className="mt-10 text-center">
            <div className="inline-flex flex-col sm:flex-row items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-6 py-4 text-sm text-indigo-100">
              <span>
                Need to update your card, download invoices, or cancel your
                monthly plan?
                {formattedPeriodEnd && (
                  <>
                    {" "}
                    {cancelAtPeriodEnd
                      ? `Your access continues until ${formattedPeriodEnd}.`
                      : `Next renewal: ${formattedPeriodEnd}.`}
                  </>
                )}
              </span>
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => openBillingPortal()}
                className="border-indigo-300/40 bg-white/10 text-white hover:bg-white/20 hover:text-white whitespace-nowrap"
              >
                {isOpeningPortal ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Opening Portal...
                  </>
                ) : (
                  "Manage Billing"
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
