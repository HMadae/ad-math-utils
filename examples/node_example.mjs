/**
 * Prints the same report as examples/python_example.py.
 *
 *     node examples/node_example.mjs
 */
import {
  breakEvenRoas,
  costCapSufficiencyCheck,
  cpaForTargetRoas,
  sampleDurationDays,
  sampleSizeForAdTest,
  targetCpa,
} from '../src/index.mjs';

const AOV = 58;
const COGS = 24.6;
const OTHER_VARIABLE = 3.2; // pick and pack, payment fee, return allowance
const contributionRate = (AOV - COGS - OTHER_VARIABLE) / AOV;

const money = (n) => n.toFixed(2);
const pct = (n) => `${(n * 100).toFixed(1)}%`;

console.log(`Order value ${money(AOV)}, contribution ${pct(contributionRate)} of revenue`);
console.log(`Break-even ROAS              ${breakEvenRoas(contributionRate).toFixed(2)}`);
console.log(`CPA at 10% profit margin     ${money(targetCpa(AOV, contributionRate, 0.1))}`);
console.log(`CPA that hits a 4.0 ROAS     ${money(cpaForTargetRoas(4, AOV))}`);

const test = sampleSizeForAdTest(0.026, 0.15);
console.log(
  `\nA/B test on a 2.6% CVR (+15%): ${test.per_variant.toLocaleString('en-US')} visitors per variant ` +
    `(${test.total.toLocaleString('en-US')} total), about ${sampleDurationDays(
      test.per_variant,
      1750,
    )} days at 1,750 per variant per day`,
);

const cap = costCapSufficiencyCheck(13.4, 210);
console.log(
  `\nBudget 210/day at a 13.4 cost cap: ${cap.sufficient ? 'enough' : 'short'} ` +
    `(${cap.projected_results_per_week.toFixed(0)} results/week, ` +
    `${money(cap.required_daily_budget)}/day needed for 50)`,
);
