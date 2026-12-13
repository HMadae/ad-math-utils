# ad-math-utils

Zero-dependency ad math for e-commerce, in **JavaScript/TypeScript** and **Python**.

Four numbers decide whether a paid-acquisition account makes money: the ROAS you
need, the CPA you can afford, the traffic a test needs, and whether the budget
behind a cost cap is enough to learn. Every calculator, spreadsheet and agency
deck computes them slightly differently; this library computes them once, in
one place, with tests, and returns the same values in both languages.

```
break-even ROAS            1 / contribution margin
target CPA                 AOV x (contribution margin - profit you want to keep)
test sample size           two-proportion z-test, per variant
cost cap sufficiency       cost cap x results per week / 7 vs. daily budget
```

## Install

**JavaScript / TypeScript** — no build step, no runtime dependencies.

```bash
npm install github:HMadae/ad-math-utils
```

```js
// ESM
import { breakEvenRoas, sampleSizeForAdTest } from 'ad-math-utils';

// CommonJS
const { breakEvenRoas } = require('ad-math-utils');
```

TypeScript definitions ship in the package (`index.d.ts`); nothing else to install.

**Python** — 3.9+, standard library only.

```bash
pip install "git+https://github.com/HMadae/ad-math-utils.git#subdirectory=python"
```

```python
from ad_math_utils import break_even_roas, sample_size_for_ad_test
```

If you would rather copy a file than add a dependency, `src/core.cjs` and
`python/ad_math_utils/__init__.py` are each self-contained.

## What each function answers

| Question | Python | JavaScript / TypeScript |
| --- | --- | --- |
| What ROAS do I need to break even? | `break_even_roas(cmr)` | `breakEvenRoas(cmr)` |
| Same, from one order's economics | `break_even_roas_from_margin(aov, cogs, other=0)` | `breakEvenRoasFromMargin({ averageOrderValue, costOfGoods, otherVariableCostPerOrder })` |
| What CPA hits a target ROAS? | `cpa_for_target_roas(roas, aov)` | `cpaForTargetRoas(roas, aov)` |
| What CPA still leaves my profit margin? | `target_cpa(aov, cmr, profit=0)` | `targetCpa(aov, cmr, profitMarginRate)` |
| ROAS on incremental revenue only | `incremental_roas(inc_revenue, spend)` | `incrementalRoas(incRevenue, spend)` |
| LTV to CAC | `ltv_cac_ratio(ltv, cac)` | `ltvCacRatio(ltv, cac)` |
| Months to earn back CAC | `payback_months(cac, monthly_gp)` | `paybackMonths(cac, monthlyGp)` |
| How many visitors does a test need? | `sample_size_for_ad_test(base, mde, alpha=0.05, power=0.8, relative=True)` | `sampleSizeForAdTest(base, mde, { alpha, power, relative })` |
| How many days will that test take? | `sample_duration_days(per_variant, daily_traffic)` | `sampleDurationDays(perVariant, dailyTraffic)` |
| Is my budget enough at a cost cap? | `cost_cap_sufficiency_check(cost, budget, results_per_week_needed=50)` | `costCapSufficiencyCheck(cost, budget, { resultsPerWeekNeeded })` |

Result objects use the same **snake_case keys** in both languages
(`per_variant`, `required_daily_budget`, …), so a Python job and a Node job
produce comparable JSON.

## Quick start

Python — one product, four answers:

```python
from ad_math_utils import (
    break_even_roas, target_cpa, sample_size_for_ad_test, cost_cap_sufficiency_check,
)

aov, cogs, other = 58.0, 24.6, 3.2              # one order, in your currency
cmr = (aov - cogs - other) / aov                 # 0.5207 contribution margin

round(break_even_roas(cmr), 2)                   # 1.92  — spend above this and you lose money
round(target_cpa(aov, cmr, 0.10), 2)             # 24.4  — CPA that still keeps 10% of revenue
sample_size_for_ad_test(0.026, 0.15).per_variant # 28039 — per variant, so 56078 visitors total
cost_cap_sufficiency_check(13.4, 210).sufficient # True  — 110 results/week at this budget
```

JavaScript — the same inputs, the same numbers:

```js
import {
  breakEvenRoas, targetCpa, sampleSizeForAdTest, costCapSufficiencyCheck,
} from 'ad-math-utils';

const [aov, cogs, other] = [58, 24.6, 3.2];
const cmr = (aov - cogs - other) / aov;

breakEvenRoas(cmr).toFixed(2);                          // '1.92'
targetCpa(aov, cmr, 0.1).toFixed(2);                    // '24.40'
sampleSizeForAdTest(0.026, 0.15).per_variant;           // 28039
costCapSufficiencyCheck(13.4, 210).sufficient;          // true
```

Runnable versions: [`examples/python_example.py`](examples/python_example.py) and
[`examples/node_example.mjs`](examples/node_example.mjs). They print identical output.

## The parts people get wrong

**Break-even ROAS uses contribution margin, not gross margin.** COGS alone is not
the whole variable cost: payment fees, pick-and-pack, shipping subsidies and the
return allowance all scale with orders. Put them in `other_variable_cost_per_order`.
Fixed costs (salaries, tools) stay out — this is contribution, so the answer tells
you when media stops *losing* money, not when the company is profitable.

**`target_cpa` with the default profit argument is the break-even CPA.** Pass a
third argument to hold profit back before buying media: `target_cpa(58, 0.521, 0.10)`
is the CPA that leaves 10% of revenue as profit, which is a smaller number and the
one you actually want as a bid ceiling.

**The sample size is a planning floor.** The two-proportion z-test assumes independent
visitors and a conversion that does not drift during the test. Real accounts have
returning users, seasonality and revenue per visitor with a long tail. Treat the
result as "fewer than this and the test cannot answer the question", not "this many
and the answer is guaranteed". If the computed treatment rate exceeds 100%, or the
effect is zero, the function raises instead of returning a meaningless number.

**The cost cap check is arithmetic, not a delivery promise.** It compares what a
budget buys at your target cost per result against the number of results per week
the account needs to learn — 50 per ad set per week is Meta's documented
learning-phase threshold and the default here, and it is a parameter because your
account may need a different figure. Whether the cost cap itself is realistic for
your funnel is a separate question: compare it with `target_cpa`.

**Money values are not rounded.** You get full precision so you can chain calls;
format at the point you show the number. Counts (`per_variant`, `total`,
`sample_duration_days`) are integers.

## In a browser instead

The same formulas, without installing anything:

- [ROAS break-even calculator](https://hmadae.github.io/tools/roas-breakeven-calculator.html) — contribution margin to break-even ROAS and max CPA
- [Ad test budget calculator](https://hmadae.github.io/tools/ad-test-budget-calculator.html) — sample size, test duration and budget for a creative or landing-page test
- [Ad account audit](https://hmadae.github.io/tools/ad-account-audit.html) — a checklist pass over structure, tracking and bidding before you trust any of the numbers above
- [Discount, bundle & LTV:CAC calculator](https://hmadae.github.io/tools/discount-bundle-ltv-calculator.html) — what a discount, a 2- or 3-unit bundle and a repeat customer leave: the break-even ROAS a promotion demands, the deepest extra bundle discount your shipping can carry, and LTV:CAC with payback in months

All four calculators and the actor list, on one page: [hmadae.github.io/tools](https://hmadae.github.io/tools/).

When the inputs have to come from the platforms rather than from your own books,
these collect them (pay per result, no subscription):

| Tool | What it pulls |
| --- | --- |
| [Meta Ad Library Analyzer](https://apify.com/illuminating_variscite/meta-ad-library-analyzer) | competitor ad copy, creatives and run dates from the Meta Ad Library |
| [Google Ads Transparency Analyzer](https://apify.com/illuminating_variscite/google-ads-transparency-analyzer) | search, display and YouTube ads a competitor is running |
| [Shopify Store Analyzer](https://apify.com/illuminating_variscite/shopify-store-analyzer) | catalogue, pricing and product changes of a Shopify store |
| [YouTube Creator Analyzer](https://apify.com/illuminating_variscite/youtube-creator-analyzer) | channel and video performance for creator seeding decisions |
| [App Store Review Analyzer](https://apify.com/illuminating_variscite/app-store-review-analyzer) | app reviews, sliced by rating and keyword |

## Development

```bash
cd python && python3 -m pytest -q     # 43 tests
node --test                           # 22 tests (Node 18+)
```

Both suites are the specification: they check known values, the direction of every
lever (more power needs more traffic, a larger effect needs less) and that invalid
input raises. The ES module and CommonJS entry points are tested to return
identical objects. See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules — no
dependencies, both languages or neither.

## License

MIT — see [LICENSE](LICENSE). Built by [Madae Studio](https://hmadae.github.io/);
issues and pull requests are welcome.
