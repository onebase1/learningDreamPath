export interface CreditPackage {
  readonly id: "basic_credits" | "standard_credits" | "premium_credits";
  readonly name: string;
  readonly credits: number;
  readonly price: number;
  readonly features: readonly string[];
}

export const CREDIT_PACKAGES = {
  BASIC: {
    id: "basic_credits",
    name: "Basic Package",
    credits: 1000,
    price: 29.99,
    features: [
      "Access to Reading Part B",
      "Up to 10 mock tests",
      "Valid for 30 days",
    ],
  },
  STANDARD: {
    id: "standard_credits",
    name: "Standard Package",
    credits: 3000,
    price: 79.99,
    features: [
      "Access to all Reading Parts",
      "Up to 30 mock tests",
      "Basic analytics",
      "Valid for 60 days",
    ],
  },
  PREMIUM: {
    id: "premium_credits",
    name: "Premium Package",
    credits: 5000,
    price: 119.99,
    features: [
      "Access to all content",
      "Unlimited mock tests",
      "Advanced analytics",
      "Priority support",
      "Valid for 90 days",
    ],
  },
} as const satisfies Record<string, CreditPackage>;

export type CreditPackageKey = keyof typeof CREDIT_PACKAGES;
export type CreditPackageId = (typeof CREDIT_PACKAGES)[CreditPackageKey]["id"];

export const CREDIT_PACKAGE_LIST: readonly CreditPackage[] =
  Object.values(CREDIT_PACKAGES);

export function getCreditPackageById(
  packageId: string
): CreditPackage | undefined {
  return CREDIT_PACKAGE_LIST.find((pkg) => pkg.id === packageId);
}

export const CREDIT_COSTS = {
  READING_B: 100,
  READING_C: 150,
  MOCK_TEST: 200,
  SPEAKING_FEEDBACK: 50,
} as const;

export type CreditUsageType = keyof typeof CREDIT_COSTS;
