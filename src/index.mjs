/**
 * ad-math-utils — ES module entry point.
 *
 * The implementation lives in core.cjs so that both `import` and `require` get
 * the exact same numbers; this file only re-exports it with ES module syntax.
 */
import core from './core.cjs';

export const {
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
} = core;

export default core;
