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

The same formulas, without installing anything. Seventy-five free tools, no account and
nothing uploaded:

| Free tool | What it answers |
| --- | --- |
| [ROAS & break-even calculator](https://hmadae.github.io/tools/roas-breakeven-calculator.html) | Order value, product cost, fees, shipping and return rate become contribution margin, break-even ROAS and break-even CPA. Add a profit target and a monthly budget for the ROAS, orders and profit that budget has to deliver. |
| [Ad test budget calculator](https://hmadae.github.io/tools/ad-test-budget-calculator.html) | Sample size, test duration and budget for a creative or landing-page test, and the smallest lift your monthly spend can detect. |
| [Ad account audit](https://hmadae.github.io/tools/ad-account-audit.html) | Paste an Ads Manager or Google Ads export: cost per order and ROAS per ad against your own break-even, a cut / keep / scale verdict with the reason, and the wasted spend at the bottom. |
| [Discount, bundle & LTV:CAC calculator](https://hmadae.github.io/tools/discount-bundle-ltv-calculator.html) | The break-even ROAS a discount, a 2- or 3-unit bundle or a repeat customer demands, the deepest extra bundle discount your shipping can carry, and LTV:CAC with payback in months. |
| [Creative fatigue & frequency calculator](https://hmadae.github.io/tools/creative-fatigue-calculator.html) | The rate frequency climbs, a Healthy / Watch / Rotate Now verdict, what the decay costs a day and the day to rotate the creative. |
| [Support escalation brief builder](https://hmadae.github.io/tools/support-escalation-brief.html) | For Meta, Google, TikTok, Amazon or Shopify support chats: a situation summary, an evidence checklist and an English and Korean escalation message, ready to paste. |
| [Ad UTM & creative naming builder](https://hmadae.github.io/tools/ad-utm-naming-builder.html) | Campaign, ad set and ad names from one taxonomy, every hook × format × audience variation as a UTM URL, Meta and Google CSV downloads and a GA4 channel check. |
| [Subscription spend & runway calculator](https://hmadae.github.io/tools/subscription-runway-calculator.html) | Monthly and yearly subscription total, share of income, cash runway in months, −30% / −50% stress tests and a cancellation order. |
| [Landing page CRO checker](https://hmadae.github.io/tools/landing-page-cro-checker.html) | 18 checks in four categories become a CRO score, the monthly leaked revenue, the target CVR and CPA, and the top three P0 fixes. |
| [Attribution discrepancy checker](https://hmadae.github.io/tools/attribution-discrepancy-checker.html) | Meta or TikTok Ads Manager, GA4 and the Shopify backend side by side: the gap split into view-through, cookie loss, UTM / Direct and returns in dollars, with the true blended MER and the safe ROAS line. |
| [UGC & influencer seeding ROI calculator](https://hmadae.github.io/tools/influencer-seeding-roi-calculator.html) | Effective seeding CPA, seeding MER, contribution profit, break-even CVR and post rate, and cash outlay against inventory cost. |
| [Creative hook & thumbstop rate analyzer](https://hmadae.github.io/tools/creative-hook-thumbstop-analyzer.html) | Thumbstop Rate, Hold Rate, Hook→click and Click→order against Meta Feed, Meta Reels and TikTok lines, the leaking gate and the week's test priority. |
| [Meta Ads CPA spike & funnel diagnoser](https://hmadae.github.io/tools/cpa-spike-diagnoser.html) | Split a CPA change across CPM, CTR, LPV rate and CVR in dollars, with a waterfall, a ROAS bridge and Fix #1. |
| [Meta Ads scaling & budget pacing calculator](https://hmadae.github.io/tools/meta-ads-scaling-pacing-calculator.html) | The 20% step ladder over 30 days: the learning-phase re-entry risk of a step above 20%, the daily budget ceiling at your target CPA, the monthly revenue and contribution there, four step-size policies and a month-to-date pacing check. |
| [Creative win-rate & hit-rate planner](https://hmadae.github.io/tools/creative-win-rate-hit-rate-planner.html) | Creatives tested, wins and hits become your win rate and hit rate with a 95% Wilson range, the chance of at least one hit this month, the hits a month a live pool needs to stand still, the cost per hit and the break-even hit rate. |
| [Incremental lift & holdout test calculator](https://hmadae.github.io/tools/incremental-lift-holdout-calculator.html) | Test group vs holdout becomes the relative lift with a 95% confidence range, incremental orders and revenue, iROAS against break-even iROAS, incremental profit, the detectable lift and the days it needs. |
| [Email/SMS retention & LTV payback calculator](https://hmadae.github.io/tools/retention-ltv-payback-calculator.html) | Monthly new customers, AOV, gross margin, churn, order frequency, CAC and flow share become gross-margin LTV, LTV:CAC, the max CAC, CAC payback in months, the 90-day and 12-month cohort P&L, the churn-cut upside and the monthly revenue at risk on the list. |
| [Competitor ad gap map & weighted share calculator](https://hmadae.github.io/tools/competitor-ad-gap-calculator.html) | The active ads and weighted days (ads × days live) three competitors hold in seven angle lanes become weighted share, lane whitespace, a gap map of open proven lanes and the lane to brief first. |
| [Agency client profit & retainer calculator](https://hmadae.github.io/tools/agency-client-profit-calculator.html) | One client account's retainer, ad-spend fee, hours, loaded hourly cost, tools and target margin become gross profit, margin, the effective hourly rate against a target, the retainer the account needs, the hours it can take, a 20% hour overrun, a 30% ad-spend cut, five gates and Fix #1. |
| [Ad spend allocation & channel mix optimizer](https://hmadae.github.io/tools/ad-spend-allocation-optimizer.html) | A monthly budget across Meta, Google and TikTok — with each channel's spend, CPA and saturation exponent k — becomes the optimizer's split by equal marginal CPA, blended CPA, orders, contribution profit, the profit ceiling, three comparison policies, five gates and Fix #1. |
| [Free shipping threshold & AOV lift calculator](https://hmadae.github.io/tools/free-shipping-threshold-calculator.html) | A store's AOV, gross margin, shipping cost and fee, paid-order share and the threshold tested become the break-even threshold (paid AOV + fee ÷ margin), the gap a crossing order needs, the AOV and contribution lift, the contribution per order ladder, five gates and Fix #1. |
| [Return rate, refund cost & exchange recovery calculator](https://hmadae.github.io/tools/return-rate-refund-calculator.html) | Monthly orders, AOV, margin, return rate, exchange share, cost per return, restock rate and ad spend become the cost per return, the returns drag on product margin, break-even ROAS after returns, the value of one point of return rate or exchange share, five gates and Fix #1. |
| [Brand vs non-brand paid search cannibalization & incrementality calculator](https://hmadae.github.io/tools/brand-search-cannibalization-calculator.html) | Monthly search budget, brand share, brand and non-brand CPCs and conversion rates, AOV, margin and the organic overlap become brand incremental ROAS against the 1 ÷ margin floor, the break-even overlap, truly incremental ROAS, the overstated contribution, the gain or loss of a shift to non-brand, five gates and Fix #1. |
| [Payment fee, chargeback & payment-rail cost calculator](https://hmadae.github.io/tools/payment-fee-chargeback-calculator.html) | Monthly orders, AOV, margin, the fee % and fixed fee, the chargeback rate and fee, the win rate and a cheaper rail become the effective take rate, processing fees, chargeback cost, the payment drag on product margin, break-even ROAS after payment costs, the break-even AOV, five gates and Fix #1. |
| [Inventory reorder point, cash cycle & ad budget cap calculator](https://hmadae.github.io/tools/inventory-cash-cycle-calculator.html) | Monthly orders, AOV, COGS %, units on hand, lead time, safety stock, supplier terms, payout delay, ad spend and a planned ad increase become days of cover, the reorder point, the cash conversion cycle, working capital, the self-funded ad budget cap and growth MER floor, five gates and Fix #1. |
| [Affiliate commission, code discount & CAC calculator](https://hmadae.github.io/tools/affiliate-commission-margin-calculator.html) | Affiliate-tracked orders, AOV, COGS %, commission %, code discount %, platform fee %, return rate, new-customer share, paid CAC and a fixed program cost become the effective take, program cost as a share of gross profit, incremental CAC against paid media, the commission ceilings, five gates and Fix #1. |
| [Wholesale net-terms, early-pay discount & factoring calculator](https://hmadae.github.io/tools/wholesale-net-terms-factoring-calculator.html) | Wholesale orders, AOV, COGS %, net terms, early-pay discount and window, take-up, factoring fee and advance, retailer deductions and cost of capital become the cost of waiting, the annualized discount and factor rates, the break-even fee, the three routes, five gates and Fix #1. |
| [Failed payment recovery, dunning & involuntary churn calculator](https://hmadae.github.io/tools/failed-payment-recovery-dunning-calculator.html) | Subscribers, monthly price, margin, failure rate, recovery, grace days, message and tool cost, incentive, lifetime and winback become the failed MRR, the dunning cost, the net kept a month, the break-even recovery, five gates and Fix #1. |
| [Referral program, reward cost & referred-customer CAC calculator](https://hmadae.github.io/tools/referral-program-cac-calculator.html) | New customers, order value, margin, referral share, friend and advocate rewards, redeemed share, repeat orders, organic share, paid CAC and app fee become the referred customers, the program cost, the referral CAC against paid, the break-even reward, five gates and Fix #1. |
| [Amazon FBA fee, referral, storage & PPC TACoS margin calculator](https://hmadae.github.io/tools/amazon-fba-fee-tacos-margin-calculator.html) | Selling price, landed cost, referral fee, FBA fulfillment fee, storage, units sold a month, return rate, return handling, restocked share, ad share, PPC spend and fixed costs become Amazon fees and the fee load, contribution before ads, the unit margin, TACoS and ACoS against break-even, the TACoS ceiling, break-even levers, five gates and Fix #1. |
| [Google Ads search waste, negative-keyword savings & blended CPA calculator](https://hmadae.github.io/tools/google-ads-search-waste-negative-keyword-calculator.html) | Monthly search spend, CPC, conversion rate, AOV, margin, the Broad & Phrase share of spend, the zero-value share within Broad & Phrase and Exact, the blockable share, the reallocation share, the hours and the hourly cost become zero-value spend, the waste share, the blended and clean CPA, break-even CPA and CPC, the negative-keyword savings, the CPA after the fix, seven break-even levers, five gates and Fix #1. |
| [Email & SMS send-cadence, unsubscribe decay & list-fatigue calculator](https://hmadae.github.io/tools/email-sms-send-cadence-fatigue-calculator.html) | Active subscribers, sends a week, joins, revenue per recipient on the first send, the share each extra send keeps, the incremental share, the first-send unsubscribe rate, unsubscribe growth, subscriber value, send cost, production hours and hourly rate become revenue per recipient, the weekly unsubscribe rate, unsubscriber value, net contribution, the net of the last send, the break-even cadence, list half-life, five gates and Fix #1. |
| [Crowdfunding & pre-order fulfilment, split-shipment & cash-flow margin calculator](https://hmadae.github.io/tools/crowdfunding-preorder-fulfilment-cash-flow-calculator.html) | Backers at close, average pledge, late pre-orders, platform fee, payment processing, landed product cost, one-time tooling, wave-1 shipping, split share, wave-2 shipping, refunds and the production deposit become contribution, margin, the cash timeline, cash at close, cash to delivery, eight levers, five gates and Fix #1. |
| [Wholesale line-sheet, distributor margin & MSRP stack calculator](https://hmadae.github.io/tools/wholesale-linesheet-distributor-margin-msrp-calculator.html) | Landed cost, wholesale price, retailer margin, distributor margin, promo and markdown funding, returns allowance, opening-order discount, MOQ, opening order, stockists, reorders and reorder units become the MSRP, net realized wholesale, wholesale margin, the MSRP multiple, opening-order and annual program profit, eight levers, five gates and Fix #1. |
| [Packaging, DIM weight & freight cube utilization calculator](https://hmadae.github.io/tools/packaging-dim-weight-freight-cube-calculator.html) | Product cost, selling price, packed product volume, carton length, width and height, actual weight, DIM divisor (139, 166 or 5000), carton and dunnage cost, freight rate, zone surcharge and orders a month become the DIM weight, billable weight, cube fill, landed cost and contribution margin, the carton height ladder, pallet and container cube fill, nine levers, five gates and Fix #1. |
| [Webinar, live-shopping & product-drop funnel economics calculator](https://hmadae.github.io/tools/webinar-live-shopping-product-drop-funnel-calculator.html) | Registrations per event, cost per registration, show-up rate, peak retention, evergreen conversion, live urgency spike, list price, live-only discount, fulfilment and payment per order, replay conversion, host and production cost and events a month become live attendees, live and replay buyers, offer revenue, the discount given away, launch cost share, contribution margin, the discount ladder, ten levers, five gates and Fix #1. |
| [Podcast & YouTube sponsorship CPM & brand-deal ROI calculator](https://hmadae.github.io/tools/podcast-youtube-sponsorship-cpm-brand-deal-calculator.html) | Views or downloads per episode, episodes in the deal, quoted CPM, flat fee per episode, agency fee, promo-code redemptions per 1,000 viewers, host-read conversion lift, promo-code discount, AOV, product cost and fulfilment per order, 12-month orders a buyer and deals a year become the effective CPM, orders, net revenue, total media cost, media cost share, CPA, ROAS, contribution margin, the promo-code ladder, ten levers, five gates and Fix #1. |
| [Pop-up shop & trade-show booth ROI calculator](https://hmadae.github.io/tools/pop-up-shop-trade-show-booth-roi-calculator.html) | Booth or space fee, travel, hotel and freight, staffing, samples, swag and booth build, visitors passing the booth, stop rate, close rate, on-site AOV, product cost and fulfilment %, lead capture rate, post-event lead value and events a year become the cost per visitor, on-site orders, on-site revenue, lead value, contribution margin, the close-rate ladder, ten levers, five gates and Fix #1. |
| [Print-on-demand apparel size-curve, return & overstock liquidation margin calculator](https://hmadae.github.io/tools/pod-apparel-size-curve-returns-liquidation-calculator.html) | Batch units, blank and print cost, retail price, core-size share (S–XL), core and tail sell-through, return rate, restock rate, return processing, liquidation recovery, drop and ad spend and drops a year become net units sold, net sell-through, net revenue, dead stock, liquidation recovery, contribution margin, the size-curve ladder, ten levers, five gates and Fix #1. |
| [Customer-support cost per ticket, AI deflection & CSAT retention calculator](https://hmadae.github.io/tools/support-cost-per-ticket-ai-deflection-csat-calculator.html) | Monthly orders, contacts per 100 orders, handle time, loaded agent cost, AI deflection, platform fee, escalation rate and cost, human and AI CSAT, churn share and lost-customer margin become the all-human bill, support cost, cost per contact, saving, blended CSAT, churn at risk, net saving, the deflection ladder, ten levers, five gates and Fix #1. |
| [Loyalty points liability, breakage & redemption margin calculator](https://hmadae.github.io/tools/loyalty-points-liability-breakage-redemption-margin-calculator.html) | Monthly orders, average order value, member share, points per $1, point value, redemption rate, points per redemption, redemption AOV lift, incremental share, gross margin, platform fee and months outstanding become points issued, breakage, redemption orders, attributed margin, net program margin, points liability, the redemption ladder, ten levers, five gates and Fix #1. |
| [B2B SDR outbound economics & quota capacity calculator](https://hmadae.github.io/tools/b2b-sdr-outbound-economics-quota-capacity-calculator.html) | SDRs, cost per SDR, tooling, dials per day, selling days, connect rate, meeting rate, show rate, close rate, ACV, gross margin and quota per SDR become dials, held demos, deals, new ARR, quota attainment, cost per held demo, CAC, CAC payback, net outbound contribution, the dial ladder, ten levers, five gates and Fix #1. |
| [SMS & WhatsApp abandoned-cart recovery calculator](https://hmadae.github.io/tools/sms-whatsapp-abandoned-cart-recovery-calculator.html) | Abandoned carts, opt-in coverage, messages a cart, delivery rate, click rate, click-to-order rate, AOV, gross margin, SMS share, SMS cost, WhatsApp cost and platform cost become reachable carts, sends, delivered messages, clicks, recovered orders, recovery rate, cost per recovered order, message cost, margin ROAS, net recovery contribution, the message ladder, ten levers, five gates and Fix #1. |
| [Product sampling & trial-to-paid CAC payback calculator](https://hmadae.github.io/tools/product-sampling-trial-to-paid-cac-payback-calculator.html) | Samples shipped, claim rate, trial-to-paid rate, first-order AOV, gross margin, first-order incentive, 12-month repeat rate, repeat orders a repeat buyer, sample product cost, pack and print, postage and fulfilment and platform fee become claims, first paid customers, CAC, first-order contribution, repeat revenue, 12-month LTV, LTV:CAC, CAC payback, net 12-month contribution, the repeat ladder, ten levers, five gates and Fix #1 |
| [Extended warranty plan attachment, claim rate & reserve calculator](https://hmadae.github.io/tools/extended-warranty-plan-attachment-claim-reserve-calculator.html) | Eligible units, attachment rate, plan price, provider fee, claim rate, claim cost, handling, spiff, cancellation rate, reserve %, reserve yield and hold months become plans, active plans, net premium, expected claims, loss ratio, net margin, reserve held, reserve coverage, interest on reserve, net contribution, the claim-rate ladder, ten levers, five gates and Fix #1 |
| [Channel partner rebate, MDF & co-op fund ROI calculator](https://hmadae.github.io/tools/channel-partner-rebate-mdf-co-op-fund-roi-calculator.html) | Partner sales, gross margin, active partners, base volume rebate, accelerator share and extra rebate, deal-registration share and extra discount, MDF/co-op accrual rate, MDF claim rate, MDF revenue return per $1 claimed and program admin cost become rebates and discounts, MDF accrued, MDF claimed and MDF-funded revenue, MDF ROI, total channel revenue, program cost, net channel profit, channel net margin, the MDF claim-rate ladder, ten levers, five gates and Fix #1. |
| [SaaS usage-based pricing: commit, overage, breakage & gross-margin calculator](https://hmadae.github.io/tools/saas-usage-commit-overage-breakage-margin-calculator.html) | Accounts, annual commit an account, commit discount, under-commit usage, over-commit share and usage, overage rate and cap, serving cost, CS cost an account, payment fees and fixed platform cost become committed list value, commit revenue, overage and waived overage, usage at list, commit utilization, price realization, gross billings, net revenue, gross profit, gross margin, fixed and CS cost, contribution, breakage revenue, the commit-utilization ladder, ten levers, five gates and Fix #1. |
| [Direct-mail catalog & postcard drop ROI calculator](https://hmadae.github.io/tools/direct-mail-catalog-postcard-drop-roi-calculator.html) | Pieces mailed, deliverable rate, response rate, average order value, repeat revenue, product margin, print, postage and list cost a piece, fixed creative and setup cost, holdout-incremental share and payment fees become orders, 12-month revenue, mail cost, ROAS, incremental ROAS, gross margin, contribution, the response-rate ladder, ten levers, five gates and Fix #1. |
| [Retail slotting-fee, shelf-velocity & payback calculator](https://hmadae.github.io/tools/retail-slotting-fee-shelf-velocity-payback-calculator.html) | Stores, SKUs, slotting fee a store-SKU, shelf velocity, month-1 ramp, shelf price, wholesale price, landed cost, trade promo, deductions, free-fill units and the fixed launch cost become year-1 units, gross wholesale, net revenue, gross profit, year-1 contribution, launch payback, unit margin, the shelf-velocity ladder, ten levers, five gates and Fix #1. |
| [Third-party delivery commission, menu-markup & order-profit calculator](https://hmadae.github.io/tools/third-party-delivery-commission-menu-markup-profit-calculator.html) | Monthly orders, items an order, in-store item price, delivery-menu markup, marketplace commission, deals, sponsored placement, refunded orders, dispute fee, food cost, packaging and the program fee become the delivery ticket, delivery subtotal, net marketplace payout, monthly contribution, order contribution margin, the markup ladder, ten levers, five gates and Fix #1. |
| [Franchise royalty, ad-fund & franchisee payback calculator](https://hmadae.github.io/tools/franchise-royalty-ad-fund-franchisee-payback-calculator.html) | Average ticket, transactions a day, days open, continuing royalty, ad fund, local marketing, cost of goods, labor, card fees, rent, other fixed costs and the initial investment become gross sales, monthly franchisee EBITDA, EBITDA margin, payback months, the transactions-a-day ladder, ten levers, five gates and Fix #1. |
| [Billboard & out-of-home (OOH) campaign ROI calculator](https://hmadae.github.io/tools/billboard-ooh-campaign-roi-calculator.html) | Vehicles a day, occupants a vehicle, days in flight, notice rate, response rate, conversion rate, average order, gross margin, media rent, production & install, campaign months and orders per buyer become monthly impressions, media CPM, gross profit, campaign net profit, ROI, payback months, the traffic ladder, ten levers, five gates and Fix #1. |
| [Gift card breakage, redemption & liability calculator](https://hmadae.github.io/tools/gift-card-breakage-redemption-liability-calculator.html) | Cards sold a month, face value, sale discount, redemption share, redemption lag, basket lift, gross margin, escheat share, card cost, payment fee, platform fee and float yield become face issued, cash collected, breakage kept, redemption sales, gross profit, program cost, float income, net contribution, the cards-a-month ladder, ten levers, five gates and Fix #1. |
| [SaaS onboarding, implementation & payback calculator](https://hmadae.github.io/tools/saas-onboarding-implementation-payback-calculator.html) | New logos a month, ACV, implementation fee, implementation hours, training hours, hour cost, tooling cost, activation rate, time-to-live, gross margin, monthly churn and the fixed onboarding stack become onboarding cost, fee coverage, uncovered cost, payback months after go-live, first-year gross profit, net onboarding cost, the logos-a-month ladder, ten gate levers, five gates and Fix #1. |
| [Field service contract rate, utilization & truck-roll calculator](https://hmadae.github.io/tools/field-service-contract-rate-utilization-truck-roll-calculator.html) | Technicians, working days, paid hours a day, on-site hours a day, visit hours a truck roll, first-visit fix rate, contract rate per billable hour, loaded tech cost, truck and dispatch cost, trip cost, parts share and fixed overhead become utilization, billable hours, truck rolls, billable revenue, delivery cost, contribution, contribution margin, bill-rate multiple, contribution per on-site hour, break-even utilization, the on-site-hours ladder, ten gate levers, five gates and Fix #1. |
| [Hotel & short-term rental OTA channel mix, RevPAR & break-even occupancy calculator](https://hmadae.github.io/tools/hotel-ota-channel-mix-revpar-break-even-occupancy-calculator.html) | Rooms, days in the month, ADR, occupancy, OTA share, OTA commission, direct channel cost, length of stay, housekeeping per stay, room variable cost, ancillary margin and fixed cost become room nights, gross room revenue, RevPAR, channel cost, net room revenue, housekeeping, GOP, GOP margin, GOPPAR, contribution per occupied room night, break-even occupancy, the occupancy ladder, ten gate levers, five gates and Fix #1. |
| [Restaurant prime cost, seat-turn & break-even covers calculator](https://hmadae.github.io/tools/restaurant-prime-cost-seat-turn-break-even-covers-calculator.html) | Seats, open days, seat turns a day, average check, food cost, food waste, hourly labor, comps and voids, card fees, other variable cost a cover, rent and fixed cost become seat days, covers, revenue, food cost incl. waste, prime cost, contribution a cover, operating profit, operating margin, revenue per seat, break-even turns, the seat-turn ladder, twelve gate levers, five gates and Fix #1. |
| [Trucking cost per mile, deadhead & break-even rate calculator](https://hmadae.github.io/tools/trucking-cost-per-mile-deadhead-break-even-rate-calculator.html) | Trucks, miles a truck a month, deadhead share, linehaul rate, fuel surcharge, mpg, diesel price, driver pay, maintenance, insurance, truck payment and overhead become total miles, loaded miles, fuel cost, variable cost a loaded mile, operating profit, operating margin, operating ratio, cost a loaded mile, break-even miles, the miles ladder, twelve levers and five gates with Fix #1. |
| [Dental chair utilization, no-show & PPO write-off calculator](https://hmadae.github.io/tools/dental-chair-utilization-no-show-ppo-write-off-calculator.html) | Chairs, clinical days, chair hours a day, booked utilization, no-show share, fee a kept chair-hour, PPO write-off, lab & supplies, clinical pay, staff, occupancy and other overhead become open, booked and kept chair-hours, production, collections, operating profit, operating margin, overhead ratio, contribution a kept chair-hour, break-even utilization, the utilization ladder, twelve levers and five gates with Fix #1. |
| [Auto repair shop labor rate, hours sold & parts margin calculator](https://hmadae.github.io/tools/auto-repair-shop-labor-rate-hours-sold-parts-margin-calculator.html) | Bays, open days a month, bay hours a day, billable hours sold, posted labor rate, service discount, parts-to-labor ratio, parts cost, technician pay a clock hour, payroll load, rent and other fixed cost become sold hours, effective labor rate, labor sales, parts sales, gross profit, technician payroll, revenue, operating profit, operating margin, cost ratio, contribution a sold hour, break-even hours sold, the hours-sold ladder, twelve levers and five gates with Fix #1. |
| [Self-storage facility occupancy, concessions & NOI calculator](https://hmadae.github.io/tools/self-storage-facility-occupancy-concessions-noi-calculator.html) | Units, occupancy, average rent, concessions, ancillary a unit, card fee, move-ins, cost a move-in, payroll, payroll load, property cost and other fixed cost become occupied units, in-place gross rent, rent revenue, effective rent, ancillary revenue, revenue, economic occupancy, card fees, marketing, payroll, fixed cost, operating profit (NOI), operating margin, contribution an occupied unit, break-even revenue and occupancy, the occupancy ladder, twelve levers and five gates with Fix #1 — 400 units at 88% keep $31,564.48, 64.56% margin. |
| [Gym & fitness studio membership churn, LTV, CAC payback & break-even members calculator](https://hmadae.github.io/tools/gym-fitness-studio-membership-churn-ltv-break-even-calculator.html) | Members, monthly dues, ancillary a member, join fee, monthly churn, new members, cost per new member, card fee, payroll, payroll load, facility cost and other fixed cost become churned members, net adds, equilibrium membership, lifetime, dues revenue, ancillary revenue, join fees, revenue, card fees, acquisition, payroll, fixed cost, operating profit, operating margin, member contribution, member LTV, LTV:CAC, CAC payback, break-even members and revenue, the churn ladder, twelve levers and five gates with Fix #1 — 600 members at 3.0% churn keep $16,417.45, 33.79% margin, 1.97-month CAC payback. |
| [Law firm billable hour utilization, realization & profit-per-partner calculator](https://hmadae.github.io/tools/law-firm-utilization-realization-profit-per-partner-calculator.html) | Attorneys, partners, available hours, utilization, standard rate, realization, collection, loaded attorney cost, support staff, overhead, marketing and other fixed cost become capacity hours, billable hours, standard value, write-downs, billed value, write-offs, collected revenue, the effective rate, attorney compensation, operating profit, operating margin, profit per partner, profit per attorney, break-even billable hours, break-even utilization, break-even attorneys and the break-even standard rate, the utilization ladder, twelve levers and five gates with Fix #1 — 8 attorneys at 70% utilization collect $279,982.08, 43.92% margin, $40,994.03 a partner. |
| [Staffing agency bill rate, pay rate & gross margin calculator](https://hmadae.github.io/tools/staffing-agency-bill-rate-pay-rate-burden-gross-margin-calculator.html) | Contractors, hours a week, weeks a year, bill rate, pay rate, payroll burden, benefits an hour, deployment, recruiter cost, sales cost, overhead and tech & marketing become capacity hours, billed hours, the bench, billings, pay, payroll burden, benefits, contractor cost, gross profit, gross margin, spread, markup, loaded cost, SG&A, operating profit, operating margin, profit per contractor, recruiting cost a contractor, break-even billings, break-even billed hours, break-even deployment, break-even contractors and the break-even bill rate, the deployment ladder, twelve levers, five gates and Fix #1. |
| [Commercial cleaning contract pricing, production rate & margin calculator](https://hmadae.github.io/tools/commercial-cleaning-contract-pricing-production-rate-margin-calculator.html) | Sites, square feet a site, visits a week, production rate, travel minutes, wage, payroll burden, supplies, contract price, field supervisor, sales & accounts and overhead become visits, hours, revenue, wages, payroll burden, labor cost, supplies, direct cost, gross profit, gross margin, loaded wage, gross profit a labor hour, SG&A, operating profit, operating margin, profit a site, price a square foot, price a visit, break-even revenue, break-even sites, break-even contract price, break-even production and break-even wage, the contract price ladder, twelve levers, five gates and Fix #1. |
| [Solar installer price per watt, cost per watt & margin calculator](https://hmadae.github.io/tools/solar-installer-price-per-watt-cost-per-watt-margin-calculator.html) | Installs a month, system size, price a watt, equipment a watt, install labor a watt, permits a job, warranty reserve, sales commission, financing fee, sales & marketing, admin payroll and overhead become watts, revenue, equipment, install labor, permits, build cost, warranty reserve, commission, financing fee, direct cost a watt, gross profit, gross margin, SG&A, operating profit, operating margin, profit a job, break-even revenue, break-even jobs, break-even price a watt, break-even equipment and labor a watt, the price ladder, twelve levers, five gates and Fix #1. |
| [Print shop price per 1,000 sheets, spoilage & margin calculator](https://hmadae.github.io/tools/print-shop-price-per-thousand-spoilage-press-rate-margin-calculator.html) | Jobs a month, run length, price per 1,000 sheets, paper and ink & plates a sheet, makeready and spoilage sheets a job, press speed, press hour cost, sales commission, sales & marketing, admin payroll and overhead become good sheets, spoilage, printed sheets, press hours, revenue, paper, ink & plates, press time, print cost, direct cost per 1,000 sheets, gross profit, gross margin, SG&A, operating profit, operating margin, profit a job, break-even revenue, break-even jobs, break-even price per 1,000, break-even paper, ink and press rate, the price ladder, thirteen levers, five gates and Fix #1. |
| [Coin laundromat utility cost, rent & margin calculator](https://hmadae.github.io/tools/laundromat-utility-cost-per-cycle-rent-margin-calculator.html) | Washers, cycles a washer a day, days open, price a cycle, utility cost a cycle, card fee %, drop-off revenue, drop-off margin %, rent, attendant payroll and other overhead become cycles, wash revenue, utility cost, card fees, wash contribution, drop-off gross profit, total revenue, total gross profit, gross margin, fixed cost, rent %, operating profit, operating margin, profit a cycle, break-even cycles, break-even price, break-even utility cost and card fee, the price ladder, fourteen levers, five gates and Fix #1. |
| [Day spa & massage studio cost and margin calculator](https://hmadae.github.io/tools/day-spa-massage-studio-cost-margin-calculator.html) | Massage clients a day, days open, massage rate, supply cost a massage, treatment rooms, facials a room, facial rate, facial cost a treatment, card fee %, labor payroll and rent become massages, facials, total visits, massage revenue, facial revenue, massage supplies, facial cost, card fees, massage contribution, facial contribution, total revenue, total gross profit, gross margin, fixed cost, rent %, operating profit, operating margin, profit a visit, break-even massages, break-even rate, break-even supply cost, break-even card fee, the rate ladder, fourteen levers, five gates and Fix #1 |
| [Tutoring & learning center cost and margin calculator](https://hmadae.github.io/tools/tutoring-learning-center-cost-margin-calculator.html) | Tutoring sessions a day, days open, session rate, supply cost a session, classrooms, students a classroom, monthly tuition, materials cost a student, card fee %, tutor payroll and rent become sessions, students, total units, session revenue, tuition revenue, session supplies, class materials cost, card fees, session contribution, tuition contribution, total revenue, total gross profit, gross margin, fixed cost, rent %, operating profit, operating margin, profit a unit, break-even sessions, break-even rate, break-even supply cost, break-even card fee, the rate ladder, fourteen levers, five gates and Fix #1 |
| [Hair salon & barbershop cost and margin calculator](https://hmadae.github.io/tools/hair-salon-barbershop-cost-margin-calculator.html) | Haircuts a day, days open, haircut rate, supply cost a haircut, chairs, color services a chair, color service price, product cost a color service, card fee %, stylist payroll and rent become haircuts, color services, total units, haircut revenue, color revenue, haircut supplies, color product cost, card fees, haircut contribution, color contribution, total revenue, total gross profit, gross margin, fixed cost, rent %, operating profit, operating margin, profit a unit, break-even haircuts, break-even rate, break-even supply cost, break-even card fee, the rate ladder, fourteen levers, five gates and Fix #1 |
| [Pet grooming & boarding salon cost and margin calculator](https://hmadae.github.io/tools/pet-grooming-boarding-salon-cost-margin-calculator.html) | Grooming pets a day, days open, grooming ticket, supply cost a pet, boarding kennels, boarding nights a kennel, boarding rate a night, boarding cost a night, card fee %, labor payroll and rent become grooms, boarding nights, total visits, grooming revenue, boarding revenue, grooming supplies, boarding cost, card fees, grooming contribution, boarding contribution, total revenue, total gross profit, gross margin, fixed cost, rent %, operating profit, operating margin, profit a visit, break-even grooming pets, break-even ticket, break-even supply cost, break-even card fee, the ticket ladder, fourteen levers, five gates and Fix #1 |
| [Car wash tunnel & unlimited club cost and margin calculator](https://hmadae.github.io/tools/car-wash-tunnel-unlimited-club-cost-margin-calculator.html) | Retail cars a day, days open, retail ticket, chemical cost a car, club members, member price, washes a member a month, card fee %, labor payroll, rent and equipment lease become retail cars, member washes, total cars, retail revenue, club revenue, chemical cost, card fees, retail contribution, club contribution, total revenue, total gross profit, gross margin, fixed cost, rent %, equipment lease %, operating profit, operating margin, profit a car, break-even retail cars, break-even ticket, break-even chemical cost, break-even card fee, the ticket ladder, fourteen levers, five gates and Fix #1 |
| [Vending machine route cost, commission & margin calculator](https://hmadae.github.io/tools/vending-machine-route-product-cost-commission-margin-calculator.html) | Machines, vends a machine a day, days open, price a vend, product cost a vend, cashless fee %, host commission %, micro-market revenue, micro-market margin %, route rent and driver payroll become vends, vending revenue, product cost, cashless fees, host commission, micro-market gross profit, vending contribution, total gross profit, fixed cost, route rent %, operating profit, operating margin, profit a vend, break-even vends, break-even price, break-even product cost, the price ladder, fourteen levers, five gates and Fix #1 |
| [Independent pharmacy reimbursement, DIR fee & front-end margin calculator](https://hmadae.github.io/tools/independent-pharmacy-reimbursement-dir-fee-front-end-margin-calculator.html) | Scripts a day, days open, reimbursement a script, drug cost a script, supplies a script, DIR fee %, front-end sales a day, front-end margin %, pharmacist payroll, technician payroll and overhead become scripts, Rx revenue, drug cost, supplies, Rx cost of goods, Rx gross profit, DIR fees, net Rx margin, front-end gross profit, total revenue, total gross profit, gross margin, payroll, SG&A, operating profit, operating margin, profit a script, break-even scripts, break-even reimbursement, break-even drug cost and DIR fee, the reimbursement ladder, fourteen levers, five gates and Fix #1. |

All seventy-five tools and the actor list, on one page: [hmadae.github.io/tools](https://hmadae.github.io/tools/).

The same studio also publishes [SupportGuard — Support Chat Copilot](https://hmadae.github.io/tools/supportguard.html),
a free Chrome extension for Meta, Google, TikTok, Amazon and Shopify support chats: agent-reply
alerts, 90/150-second unanswered warnings, self-diagnosis for 42 platform errors and 15
support templates with re-entry briefs. It runs entirely on your machine — no server, no API,
no account. The free brief builder above is the web version of its support briefs.

### If you would rather fill in cells than call functions

The same arithmetic is also sold as working Excel and Google Sheets files, for the people on
the team who do not open a terminal. They are optional — this library stays MIT and free to
copy:

| Product | What it holds | Price |
| --- | --- | --- |
| [2026 E-commerce Ad Math Cheatsheet](https://bgbg6.gumroad.com/l/ad-math-cheatsheet) | One A4 page of the six formulas, plus a three-tab mini Excel that holds your own inputs — the free start before the workbooks below | $0+ |
| [Ad Math & Audit Starter Pack](https://hmadae.github.io/products/ad-math-audit-starter-pack.html) | Excel unit-economics and ROAS tracker, ad test sample-size planner and a 10-page 12-block store audit scorecard | $12 |
| [Ad Profit OS](https://hmadae.github.io/products/ad-profit-os.html) | 12-tab profit dashboard for Meta, Google Ads and TikTok: break-even ROAS from six numbers, SCALE / KEEP / CUT on every campaign, a fatigue date, a test planner and an 8:00 email digest | $29 Solo / $49 Agency |
| [Creative Test Autopilot](https://hmadae.github.io/products/creative-test-autopilot.html) | 10-tab workbook and Apps Script that judge every Meta creative KILL / KEEP / SCALE / NEED_DATA, with a fatigue swap date, a UGC brief generator and a Monday digest — the 54-page Creative Testing Kit included | $29 |
| [Shopify & Meta LP CRO Kit](https://hmadae.github.io/products/shopify-meta-lp-cro-kit.html) | 11-tab workbook: a 36-check product page score out of 100, the monthly revenue at stake at each funnel step, a 16-test A/B backlog ranked by ICE + PXL, six copy blocks and a Google Doc audit | $29 Solo / $49 Agency |
| [UGC & Influencer Seeding OS](https://hmadae.github.io/products/ugc-influencer-seeding-os.html) | 11-tab workbook: 60-creator pipeline, shipment and cost ledger, usage-rights tracker, affiliate attribution, whitelisting ROAS with SCALE / ITERATE / CUT, a creator scorecard and a 13-week dashboard | $29 Solo / $49 Agency |
| [Retention & LTV Email/SMS Profit OS](https://hmadae.github.io/products/retention-ltv-os.html) | 12-tab workbook and Code.gs: nine flow verdicts SCALE / OPTIMIZE / REBUILD / BUILD, a 54-campaign log, 13-week list health, RFM revenue at risk, cohort LTV and CAC payback, with a Monday digest, review Doc and winback brief | $29 Solo / $49 Agency |
| [Ad Account Audit Report Kit](https://hmadae.github.io/products/ad-account-audit-report-kit.html) | 12-tab workbook: a 36-check Meta + Google account score out of 100, monthly wasted budget by driver and campaign, cut / keep / scale on every ad, an 18-action 90-day roadmap and a formatted Google Doc report | $39 Solo / $69 Agency |
| [Competitor Ad Teardown Kit](https://hmadae.github.io/products/competitor-ad-teardown-kit.html) | 11-tab workbook and Apps Script that pull three competitors' Meta ads, Google creatives, Shopify products and YouTube videos through five Apify actors — tagged by hook, angle, offer and funnel stage, with a gap map and a swipe list | $39 |
| [White-Label Client Report Kit](https://hmadae.github.io/products/white-label-client-report-kit.html) | 12-tab Sheets hub: Meta, Google and Shopify exports become a 3-page white-label Looker Studio report on the free Sheets connector, with a 5-bullet client email draft | $39 |
| [Ad Profit Suite](https://hmadae.github.io/products/ad-profit-suite.html) | All four kits in one loop — Competitor Ad Teardown Kit → Creative Test Autopilot → Ad Profit OS → White-Label Client Report Kit: 36 kit files and a 5-page Suite guide | $89 Solo / $109 Agency |

The four kits in the Suite come to $136 Solo or $156 Agency bought separately, so the
Suite saves $47 either way.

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
