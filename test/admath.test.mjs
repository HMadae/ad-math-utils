import test from 'node:test';
import assert from 'node:assert/strict';

import {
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
} from '../src/index.mjs';

const approx = (actual, expected, tolerance = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );

test('breakEvenRoas: 40% contribution margin needs 2.5x', () => {
  approx(breakEvenRoas(0.4), 2.5);
  approx(breakEvenRoas(1), 1);
});

test('breakEvenRoas: rejects out-of-range rates', () => {
  for (const bad of [0, -0.1, 1.2]) {
    assert.throws(() => breakEvenRoas(bad), RangeError);
  }
  assert.throws(() => breakEvenRoas('0.4'), TypeError);
  assert.throws(() => breakEvenRoas(Number.NaN), TypeError);
});

test('breakEvenRoasFromMargin: unit economics of one order', () => {
  approx(breakEvenRoasFromMargin({ averageOrderValue: 60, costOfGoods: 30, otherVariableCostPerOrder: 6 }), 2.5);
  approx(breakEvenRoasFromMargin({ averageOrderValue: 50, costOfGoods: 20 }), 50 / 30);
});

test('breakEvenRoasFromMargin: rejects orders with no contribution left', () => {
  assert.throws(() => breakEvenRoasFromMargin({ averageOrderValue: 40, costOfGoods: 40 }), RangeError);
  assert.throws(() => breakEvenRoasFromMargin({ averageOrderValue: 40, costOfGoods: 30, otherVariableCostPerOrder: 15 }), RangeError);
  assert.throws(() => breakEvenRoasFromMargin(null), TypeError);
});

test('targetCpa: break-even and profit-target variants', () => {
  approx(targetCpa(60, 0.4), 24);
  approx(targetCpa(60, 0.4, 0.1), 18);
});

test('targetCpa: rejects impossible profit targets', () => {
  assert.throws(() => targetCpa(60, 0.4, 0.4), RangeError);
  assert.throws(() => targetCpa(60, 0.4, -0.05), RangeError);
  assert.throws(() => targetCpa(0, 0.4), RangeError);
});

test('cpaForTargetRoas', () => {
  approx(cpaForTargetRoas(4, 60), 15);
  assert.throws(() => cpaForTargetRoas(0, 60), RangeError);
});

test('efficiency ratios', () => {
  approx(incrementalRoas(12000, 4000), 3);
  approx(incrementalRoas(-500, 1000), -0.5);
  approx(ltvCacRatio(180, 60), 3);
  approx(paybackMonths(60, 20), 3);
  assert.throws(() => incrementalRoas(12000, 0), RangeError);
  assert.throws(() => ltvCacRatio(180, 0), RangeError);
  assert.throws(() => paybackMonths(60, 0), RangeError);
});

test('sampleSizeForAdTest: 3% baseline, 20% relative lift', () => {
  const result = sampleSizeForAdTest(0.03, 0.2);
  assert.equal(result.per_variant, 13914);
  assert.equal(result.total, 27828);
  approx(result.treatment_rate, 0.036);
  approx(result.absolute_lift, 0.006);
  approx(result.relative_lift, 0.2);
  assert.equal(result.alpha, 0.05);
  assert.equal(result.power, 0.8);
});

test('sampleSizeForAdTest: relative and absolute forms agree', () => {
  const relative = sampleSizeForAdTest(0.03, 0.2, { relative: true });
  const absolute = sampleSizeForAdTest(0.03, 0.006, { relative: false });
  assert.equal(relative.per_variant, absolute.per_variant);
  approx(relative.treatment_rate, absolute.treatment_rate);
});

test('sampleSizeForAdTest: direction of every lever', () => {
  const base = sampleSizeForAdTest(0.03, 0.2);
  assert.ok(sampleSizeForAdTest(0.03, 0.5).per_variant < base.per_variant);
  assert.ok(sampleSizeForAdTest(0.03, 0.2, { power: 0.95 }).per_variant > base.per_variant);
  assert.ok(sampleSizeForAdTest(0.03, 0.2, { alpha: 0.01 }).per_variant > base.per_variant);
  assert.ok(sampleSizeForAdTest(0.03, 0.2, { alpha: 0.1 }).per_variant < base.per_variant);
  assert.ok(sampleSizeForAdTest(0.1, 0.2).per_variant < base.per_variant);
});

test('sampleSizeForAdTest: exact estimate rounds up to the returned count', () => {
  const result = sampleSizeForAdTest(0.05, 0.15);
  assert.equal(Math.ceil(result.per_variant_exact), result.per_variant);
});

test('sampleSizeForAdTest: rejects impossible inputs', () => {
  for (const [baseline, mde] of [[0, 0.2], [1, 0.2], [0.03, 0], [0.03, -1], [0.9, 0.5]]) {
    assert.throws(() => sampleSizeForAdTest(baseline, mde), RangeError);
  }
  assert.throws(() => sampleSizeForAdTest(0.03, 0.2, { power: 1.5 }), RangeError);
  assert.throws(() => sampleSizeForAdTest(0.03, 0.2, { alpha: 0 }), RangeError);
});

test('sampleDurationDays', () => {
  assert.equal(sampleDurationDays(13914, 2000), 7);
  assert.equal(sampleDurationDays(13914, 5000), 3);
  assert.throws(() => sampleDurationDays(13914, 0), RangeError);
});

test('costCapSufficiencyCheck: sufficient budget', () => {
  const check = costCapSufficiencyCheck(15, 300);
  assert.equal(check.sufficient, true);
  approx(check.required_daily_budget, (15 * 50) / 7);
  approx(check.projected_results_per_week, 140);
  assert.equal(check.shortfall_daily, 0);
  approx(check.headroom_daily, 300 - (15 * 50) / 7);
});

test('costCapSufficiencyCheck: insufficient budget', () => {
  const check = costCapSufficiencyCheck(15, 50);
  assert.equal(check.sufficient, false);
  approx(check.projected_results_per_week, (50 / 15) * 7);
  approx(check.shortfall_daily, (15 * 50) / 7 - 50);
  assert.equal(check.headroom_daily, 0);
});

test('costCapSufficiencyCheck: exactly at the threshold counts as sufficient', () => {
  const cost = 10;
  assert.equal(costCapSufficiencyCheck(cost, (cost * 50) / 7).sufficient, true);
});

test('costCapSufficiencyCheck: custom threshold', () => {
  const check = costCapSufficiencyCheck(20, 100, { resultsPerWeekNeeded: 30 });
  assert.equal(check.results_per_week_needed, 30);
  approx(check.required_daily_budget, (20 * 30) / 7);
  assert.equal(check.sufficient, true);
});

test('costCapSufficiencyCheck: rejects non-positive inputs', () => {
  for (const [cost, budget] of [[0, 100], [10, 0], [-5, 100]]) {
    assert.throws(() => costCapSufficiencyCheck(cost, budget), RangeError);
  }
});

test('inverseNormal: known quantiles', () => {
  approx(inverseNormal(0.975), 1.959963984540054, 1e-8);
  approx(inverseNormal(0.5), 0, 1e-12);
  approx(inverseNormal(0.8), 0.8416212335729143, 1e-8);
  approx(inverseNormal(0.01), -2.3263478740408408, 1e-8);
  assert.throws(() => inverseNormal(0), RangeError);
});
