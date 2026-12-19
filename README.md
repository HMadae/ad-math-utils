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
`python/ad_math_utils/__init__.py` are each self-contained: drop one into your project
and import it by path — every function, no install and no lockfile entry.

### Check it in sixty seconds

No install, no build step — clone and run the two example scripts, which print the same
numbers from the same inputs:

```bash
git clone --depth 1 https://github.com/HMadae/ad-math-utils.git
cd ad-math-utils
python3 examples/python_example.py     # Python 3.9+, standard library only
node examples/node_example.mjs         # Node 18+
```

Both test suites also run straight from the clone (`cd python && python3 -m pytest -q`,
`node --test`); see [Development](#development).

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

The same formulas, without installing anything. Five free calculators, no account and
nothing uploaded:

- [ROAS break-even calculator](https://hmadae.github.io/tools/roas-breakeven-calculator.html) — contribution margin to break-even ROAS and max CPA
- [Ad test budget calculator](https://hmadae.github.io/tools/ad-test-budget-calculator.html) — sample size, test duration and budget for a creative or landing-page test
- [Ad account audit](https://hmadae.github.io/tools/ad-account-audit.html) — paste an Ads Manager or Google Ads export, get cost per order and ROAS per ad against your own break-even, with a cut / keep / scale call
- [Discount, bundle & LTV:CAC calculator](https://hmadae.github.io/tools/discount-bundle-ltv-calculator.html) — what a discount, a 2- or 3-unit bundle and a repeat customer leave: the break-even ROAS a promotion demands, the deepest extra bundle discount your shipping can carry, and LTV:CAC with payback in months
- [Creative fatigue & frequency calculator](https://hmadae.github.io/tools/creative-fatigue-calculator.html) — the rate frequency climbs, a fatigue score, what the decay costs a day and the day to rotate the creative

A sixth free tool covers the question those numbers cannot — what to send Meta, Google,
TikTok, Amazon or Shopify support when a chat closes before the fix lands:

- [Support escalation brief builder](https://hmadae.github.io/tools/support-escalation-brief.html) — pick the platform and the issue, paste the error banner and tick what you have already tried; get a situation summary, an evidence checklist and an English and Korean escalation message in about ten seconds, ready to paste into chat or email

All six tools and the actor list, on one page: [hmadae.github.io/tools](https://hmadae.github.io/tools/).

The same studio also publishes [SupportGuard — Support Chat Copilot](https://hmadae.github.io/tools/supportguard.html),
a free Chrome extension for Meta, Google, TikTok, Amazon and Shopify support chats: agent-reply
alerts, 90/150-second unanswered warnings, self-diagnosis for 42 platform errors and 15
support templates with re-entry briefs. It runs entirely on your machine — no server, no API,
no account. The free brief builder above is the web version of its support briefs.

### If you would rather fill in cells than call functions

The same arithmetic is also sold as working Excel files, for the people on the team who
do not open a terminal. They are optional — this library stays MIT and free to copy:

| Workbook | What it holds | Price |
| --- | --- | --- |
| [2026 E-commerce Ad Math & Break-Even Cheatsheet](https://bgbg6.gumroad.com/l/ad-math-cheatsheet) | One A4 page of the six formulas, plus a three-tab mini Excel that holds your own inputs — the free start before the workbooks below | $0+ |
| [Ad Math & Audit Starter Pack](https://bgbg6.gumroad.com/l/ad-math-audit-starter-pack) | Unit-economics and ROAS tracker, ad test sample-size planner, 12-block store audit scorecard — two live-formula workbooks and a 10-page PDF | $12 (~$6 with code `PH50` until 22 December 2026) |
| [Meta Ads Creative Testing Kit](https://bgbg6.gumroad.com/l/meta-ads-creative-testing-kit) | 44-page playbook, 60 hooks, a 28-day test calendar, a variant tracker and a decision log | $29 (~$14.50 with `PH50`) |
| [The E-Commerce Growth Bundle](https://bgbg6.gumroad.com/l/ecommerce-growth-bundle) | The product-page, Meta ads and micro-influencer kits in one ZIP, 27 files | $79 instead of $147 (~$39.50 with `PH50`) |

Every purchase is a one-time download with a 30-day refund; nothing connects to your
store or ad account. The formulas in the workbooks are the ones in this repository.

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

65 tests in total, and both suites run from a fresh clone with nothing installed beyond
Python 3.9+ and Node 18+.

Both suites are the specification: they check known values, the direction of every
lever (more power needs more traffic, a larger effect needs less) and that invalid
input raises. The ES module and CommonJS entry points are tested to return
identical objects. See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules — no
dependencies, both languages or neither.

## License

MIT — see [LICENSE](LICENSE). Built by [Madae Studio](https://hmadae.github.io/);
issues and pull requests are welcome.
