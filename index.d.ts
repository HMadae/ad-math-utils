/**
 * Type definitions for ad-math-utils.
 *
 * Result objects use snake_case keys in both the JS and Python builds.
 */

export interface OrderEconomics {
  averageOrderValue: number;
  costOfGoods: number;
  otherVariableCostPerOrder?: number;
}

export interface SampleSizeOptions {
  /** Two-sided false-positive rate. Default 0.05. */
  alpha?: number;
  /** 1 minus the false-negative rate. Default 0.8. */
  power?: number;
  /** Treat minDetectableEffect as a relative lift (default) or an absolute one. */
  relative?: boolean;
}

export interface SampleSize {
  per_variant: number;
  total: number;
  per_variant_exact: number;
  baseline_rate: number;
  treatment_rate: number;
  absolute_lift: number;
  relative_lift: number;
  alpha: number;
  power: number;
}

export interface CostCapOptions {
  /** Optimisation events per week the account needs. Default 50 (Meta learning phase). */
  resultsPerWeekNeeded?: number;
}

export interface CostCapCheck {
  sufficient: boolean;
  required_daily_budget: number;
  daily_budget: number;
  projected_results_per_week: number;
  results_per_week_needed: number;
  shortfall_daily: number;
  headroom_daily: number;
}

/** ROAS at which ad spend equals contribution margin (profit = 0). */
export function breakEvenRoas(contributionMarginRate: number): number;

/** Break-even ROAS computed from one order's unit economics. */
export function breakEvenRoasFromMargin(economics: OrderEconomics): number;

/** The CPA that lands exactly on targetRoas. */
export function cpaForTargetRoas(targetRoas: number, averageOrderValue: number): number;

/** Highest CPA that keeps the requested profit margin (default 0 = break even). */
export function targetCpa(
  averageOrderValue: number,
  contributionMarginRate: number,
  targetProfitMarginRate?: number,
): number;

/** ROAS measured only on revenue the ads caused. */
export function incrementalRoas(incrementalRevenue: number, adSpend: number): number;

/** Lifetime value divided by customer acquisition cost. */
export function ltvCacRatio(lifetimeValue: number, cac: number): number;

/** Months of gross profit needed to earn back the acquisition cost. */
export function paybackMonths(cac: number, monthlyGrossProfitPerCustomer: number): number;

/** Visitors per variant for a two-variant conversion test. */
export function sampleSizeForAdTest(
  baselineRate: number,
  minDetectableEffect: number,
  options?: SampleSizeOptions,
): SampleSize;

/** Whole days needed to fill one variant at a given daily traffic level. */
export function sampleDurationDays(
  perVariantSampleSize: number,
  dailyTrafficPerVariant: number,
): number;

/** Does this daily budget deliver enough results at a cost cap bid? */
export function costCapSufficiencyCheck(
  targetCostPerResult: number,
  dailyBudget: number,
  options?: CostCapOptions,
): CostCapCheck;

/** Inverse of the standard normal CDF. */
export function inverseNormal(p: number): number;

declare const _default: {
  breakEvenRoas: typeof breakEvenRoas;
  breakEvenRoasFromMargin: typeof breakEvenRoasFromMargin;
  cpaForTargetRoas: typeof cpaForTargetRoas;
  targetCpa: typeof targetCpa;
  incrementalRoas: typeof incrementalRoas;
  ltvCacRatio: typeof ltvCacRatio;
  paybackMonths: typeof paybackMonths;
  sampleSizeForAdTest: typeof sampleSizeForAdTest;
  sampleDurationDays: typeof sampleDurationDays;
  costCapSufficiencyCheck: typeof costCapSufficiencyCheck;
  inverseNormal: typeof inverseNormal;
};

export default _default;
