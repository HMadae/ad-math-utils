'use strict';

/**
 * ad-math-utils — zero-dependency ad math for e-commerce marketers and engineers.
 *
 * Four questions this module answers without opening a spreadsheet:
 *   - What ROAS do I need to break even?            -> breakEvenRoas()
 *   - What CPA can I afford and still make profit?  -> targetCpa()
 *   - How much traffic does an A/B test need?       -> sampleSizeForAdTest()
 *   - Is my daily budget enough at a cost cap?      -> costCapSufficiencyCheck()
 *
 * Every function is pure arithmetic on numbers you already have. No network, no
 * dependencies, no account. Money values are returned unrounded so you can chain
 * calls; round where you show them.
 *
 * Result objects use the same snake_case keys as the Python twin in
 * `python/ad_math_utils`, so output from either language can be compared
 * directly.
 */

// ---------------------------------------------------------------------------
// validation helpers
// ---------------------------------------------------------------------------
function finite(name, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number, got ${String(value)}`);
  }
  return value;
}

/** A rate in (0, 1]: a margin, a conversion rate, a share of revenue. */
function rate(name, value) {
  finite(name, value);
  if (value <= 0 || value > 1) {
    throw new RangeError(`${name} must be greater than 0 and at most 1, got ${value}`);
  }
  return value;
}

function positive(name, value) {
  finite(name, value);
  if (value <= 0) {
    throw new RangeError(`${name} must be greater than 0, got ${value}`);
  }
  return value;
}

/**
 * Inverse of the standard normal CDF (Acklam's rational approximation,
 * relative error below 1.15e-9). Kept here so the package has no dependencies.
 */
function inverseNormal(p) {
  finite('p', p);
  if (p <= 0 || p >= 1) throw new RangeError(`p must be between 0 and 1, got ${p}`);

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q;
  let r;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

// ---------------------------------------------------------------------------
// ROAS
// ---------------------------------------------------------------------------
/**
 * The ROAS at which ad spend equals contribution margin (profit = 0).
 *
 * @param {number} contributionMarginRate share of revenue left after COGS and
 *   other variable costs, e.g. 0.4 for 40%
 * @returns {number}
 */
function breakEvenRoas(contributionMarginRate) {
  return 1 / rate('contributionMarginRate', contributionMarginRate);
}

/**
 * Break-even ROAS computed from the unit economics of one order.
 *
 * @param {object} economics
 * @param {number} economics.averageOrderValue
 * @param {number} economics.costOfGoods
 * @param {number} [economics.otherVariableCostPerOrder=0]
 * @returns {number}
 */
function breakEvenRoasFromMargin(economics) {
  if (economics === null || typeof economics !== 'object') {
    throw new TypeError('breakEvenRoasFromMargin expects an object of order economics');
  }
  const { averageOrderValue, costOfGoods, otherVariableCostPerOrder = 0 } = economics;
  const aov = positive('averageOrderValue', averageOrderValue);
  const cogs = finite('costOfGoods', costOfGoods);
  const other = finite('otherVariableCostPerOrder', otherVariableCostPerOrder);
  const contribution = aov - cogs - other;
  if (contribution <= 0) {
    throw new RangeError(
      'costOfGoods + otherVariableCostPerOrder must be lower than averageOrderValue, ' +
        `got ${cogs + other} against ${aov}`,
    );
  }
  return aov / contribution;
}

/**
 * The CPA that lands exactly on `targetRoas`.
 */
function cpaForTargetRoas(targetRoas, averageOrderValue) {
  return positive('averageOrderValue', averageOrderValue) / positive('targetRoas', targetRoas);
}

/**
 * The highest CPA that still leaves the profit margin you want.
 *
 * With the default `targetProfitMarginRate = 0` this is the break-even CPA
 * (AOV x contribution margin).
 */
function targetCpa(averageOrderValue, contributionMarginRate, targetProfitMarginRate = 0) {
  const aov = positive('averageOrderValue', averageOrderValue);
  const cmr = rate('contributionMarginRate', contributionMarginRate);
  const target = finite('targetProfitMarginRate', targetProfitMarginRate);
  if (target < 0) {
    throw new RangeError(`targetProfitMarginRate must be 0 or more, got ${target}`);
  }
  if (target >= cmr) {
    throw new RangeError(
      'targetProfitMarginRate must be lower than contributionMarginRate, ' +
        `got ${target} against ${cmr}`,
    );
  }
  return aov * (cmr - target);
}

// ---------------------------------------------------------------------------
// efficiency ratios
// ---------------------------------------------------------------------------
/** ROAS measured only on revenue the ads actually caused (holdout, geo test). */
function incrementalRoas(incrementalRevenue, adSpend) {
  return finite('incrementalRevenue', incrementalRevenue) / positive('adSpend', adSpend);
}

/** Lifetime value divided by customer acquisition cost. */
function ltvCacRatio(lifetimeValue, cac) {
  return finite('lifetimeValue', lifetimeValue) / positive('cac', cac);
}

/** Months of gross profit needed to earn back the acquisition cost. */
function paybackMonths(cac, monthlyGrossProfitPerCustomer) {
  return positive('cac', cac) / positive('monthlyGrossProfitPerCustomer', monthlyGrossProfitPerCustomer);
}

// ---------------------------------------------------------------------------
// test sizing
// ---------------------------------------------------------------------------
/**
 * Visitors per variant for a two-variant conversion test.
 *
 * Uses the standard two-proportion normal approximation, so treat the answer
 * as a planning floor: tiny baselines and heavy-tailed revenue per visitor need
 * more, not less.
 *
 * @param {number} baselineRate current conversion rate, e.g. 0.03 for 3%
 * @param {number} minDetectableEffect smallest change you care about. With
 *   `relative: true` (default), 0.2 means a 20% relative lift (3.0% -> 3.6%);
 *   with `relative: false` it is an absolute difference (0.006 for the same test).
 * @param {object} [options]
 * @param {number} [options.alpha=0.05] two-sided false-positive rate
 * @param {number} [options.power=0.8] 1 minus the false-negative rate
 * @param {boolean} [options.relative=true]
 * @returns {{per_variant: number, total: number, per_variant_exact: number,
 *   baseline_rate: number, treatment_rate: number, absolute_lift: number,
 *   relative_lift: number, alpha: number, power: number}}
 */
function sampleSizeForAdTest(baselineRate, minDetectableEffect, options = {}) {
  const { alpha = 0.05, power = 0.8, relative = true } = options;
  const p1 = rate('baselineRate', baselineRate);
  const mde = finite('minDetectableEffect', minDetectableEffect);
  finite('alpha', alpha);
  finite('power', power);

  if (!(alpha > 0 && alpha < 1)) {
    throw new RangeError(`alpha must be between 0 and 1, got ${alpha}`);
  }
  if (!(power > 0 && power < 1)) {
    throw new RangeError(`power must be between 0 and 1, got ${power}`);
  }
  if (mde === 0) {
    throw new RangeError('minDetectableEffect must not be 0');
  }

  const p2 = relative ? p1 * (1 + mde) : p1 + mde;
  if (!(p2 > 0 && p2 < 1)) {
    throw new RangeError(
      'minDetectableEffect produces an impossible treatment rate: ' +
        `baseline ${p1} becomes ${p2}`,
    );
  }

  const zAlpha = inverseNormal(1 - alpha / 2);
  const zPower = inverseNormal(power);
  const pBar = (p1 + p2) / 2;
  const delta = Math.abs(p2 - p1);

  const numerator = Math.pow(
    zAlpha * Math.sqrt(2 * pBar * (1 - pBar)) +
      zPower * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)),
    2,
  );
  const exact = numerator / (delta * delta);
  const perVariant = Math.ceil(exact);

  return {
    per_variant: perVariant,
    total: perVariant * 2,
    per_variant_exact: exact,
    baseline_rate: p1,
    treatment_rate: p2,
    absolute_lift: p2 - p1,
    relative_lift: (p2 - p1) / p1,
    alpha,
    power,
  };
}

/** Whole days needed to fill one variant at a given daily traffic level. */
function sampleDurationDays(perVariantSampleSize, dailyTrafficPerVariant) {
  const sample = positive('perVariantSampleSize', perVariantSampleSize);
  const traffic = positive('dailyTrafficPerVariant', dailyTrafficPerVariant);
  return Math.ceil(sample / traffic);
}

// ---------------------------------------------------------------------------
// budget vs. cost cap
// ---------------------------------------------------------------------------
/**
 * Does this daily budget deliver enough results at a cost cap bid?
 *
 * Ad platforms that optimise with a cost cap (Meta "cost per result goal",
 * Google target CPA) need a steady flow of results to learn. Meta documents 50
 * optimisation events per ad set per week to leave the learning phase; that is
 * the default here, and it is a parameter so you can use your own threshold.
 *
 * `sufficient` answers only whether the budget can buy that many results at the
 * target cost. It says nothing about whether the cost cap itself is realistic
 * for your funnel — compare `targetCostPerResult` with targetCpa() for that.
 *
 * @param {number} targetCostPerResult
 * @param {number} dailyBudget
 * @param {object} [options]
 * @param {number} [options.resultsPerWeekNeeded=50]
 * @returns {{sufficient: boolean, required_daily_budget: number, daily_budget: number,
 *   projected_results_per_week: number, results_per_week_needed: number,
 *   shortfall_daily: number, headroom_daily: number}}
 */
function costCapSufficiencyCheck(targetCostPerResult, dailyBudget, options = {}) {
  const { resultsPerWeekNeeded = 50 } = options;
  const cost = positive('targetCostPerResult', targetCostPerResult);
  const budget = positive('dailyBudget', dailyBudget);
  const needed = positive('resultsPerWeekNeeded', resultsPerWeekNeeded);

  const requiredDaily = (cost * needed) / 7;
  const projectedWeekly = (budget / cost) * 7;

  return {
    sufficient: budget >= requiredDaily,
    required_daily_budget: requiredDaily,
    daily_budget: budget,
    projected_results_per_week: projectedWeekly,
    results_per_week_needed: needed,
    shortfall_daily: Math.max(0, requiredDaily - budget),
    headroom_daily: Math.max(0, budget - requiredDaily),
  };
}

module.exports = {
  breakEvenRoas,
  breakEvenRoasFromMargin,
  cpaForTargetRoas,
  targetCpa,
  incrementalRoas,
  ltvCacRatio,
  paybackMonths,
  sampleSizeForAdTest,
  sampleDurationDays,
  costCapSufficiencyCheck,
  inverseNormal,
};
