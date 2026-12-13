"""ad_math_utils — zero-dependency ad math for e-commerce marketers and engineers.

Four questions this library answers without opening a spreadsheet:

* What ROAS do I need to break even?            -> :func:`break_even_roas`
* What CPA can I afford and still make profit?  -> :func:`target_cpa`
* How much traffic does an A/B test need?       -> :func:`sample_size_for_ad_test`
* Is my daily budget enough at a cost cap?      -> :func:`cost_cap_sufficiency_check`

Every function is pure arithmetic on numbers you already have. No network, no
dependencies, no account. Money values are returned unrounded so you can chain
calls; round at the point you show them.

The JavaScript/TypeScript twin lives in ``src/`` and returns the same values
under the same snake_case keys, so a report generated in one language can be
compared with the other.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass
from statistics import NormalDist

__version__ = "0.1.0"

__all__ = [
    "SampleSize",
    "CostCapCheck",
    "break_even_roas",
    "break_even_roas_from_margin",
    "cpa_for_target_roas",
    "target_cpa",
    "incremental_roas",
    "ltv_cac_ratio",
    "payback_months",
    "sample_size_for_ad_test",
    "cost_cap_sufficiency_check",
    "sample_duration_days",
]

_NORMAL = NormalDist()


# --------------------------------------------------------------------------
# validation helpers
# --------------------------------------------------------------------------
def _finite(name: str, value: float) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise TypeError(f"{name} must be a number, got {type(value).__name__}")
    value = float(value)
    if not math.isfinite(value):
        raise ValueError(f"{name} must be finite, got {value!r}")
    return value


def _rate(name: str, value: float) -> float:
    """A rate in (0, 1] — a margin, a conversion rate, a share of revenue."""
    value = _finite(name, value)
    if value <= 0 or value > 1:
        raise ValueError(f"{name} must be greater than 0 and at most 1, got {value}")
    return value


def _positive(name: str, value: float) -> float:
    value = _finite(name, value)
    if value <= 0:
        raise ValueError(f"{name} must be greater than 0, got {value}")
    return value


# --------------------------------------------------------------------------
# result types
# --------------------------------------------------------------------------
@dataclass(frozen=True)
class SampleSize:
    """Result of :func:`sample_size_for_ad_test`.

    ``per_variant`` is the number of visitors (or impressions, or sessions)
    each variant needs. ``per_variant_exact`` is the same figure before it is
    rounded up, which is useful when you want to reason about how close a test
    plan is to the threshold.
    """

    per_variant: int
    total: int
    per_variant_exact: float
    baseline_rate: float
    treatment_rate: float
    absolute_lift: float
    relative_lift: float
    alpha: float
    power: float

    def as_dict(self) -> dict:
        return asdict(self)


@dataclass(frozen=True)
class CostCapCheck:
    """Result of :func:`cost_cap_sufficiency_check`."""

    sufficient: bool
    required_daily_budget: float
    daily_budget: float
    projected_results_per_week: float
    results_per_week_needed: float
    shortfall_daily: float
    headroom_daily: float

    def as_dict(self) -> dict:
        return asdict(self)


# --------------------------------------------------------------------------
# ROAS
# --------------------------------------------------------------------------
def break_even_roas(contribution_margin_rate: float) -> float:
    """The ROAS at which ad spend equals contribution margin (profit = 0).

    ``contribution_margin_rate`` is what is left of revenue after cost of goods
    and other variable costs, as a share of revenue (0.40 for 40%). Shipping,
    payment fees and pick-and-pack belong in that number when they scale with
    each order.

    >>> round(break_even_roas(0.40), 2)
    2.5
    """
    return 1.0 / _rate("contribution_margin_rate", contribution_margin_rate)


def break_even_roas_from_margin(
    average_order_value: float,
    cost_of_goods: float,
    other_variable_cost_per_order: float = 0.0,
) -> float:
    """Break-even ROAS computed from the unit economics of one order.

    >>> round(break_even_roas_from_margin(60, 30, 6), 2)
    2.5
    """
    aov = _positive("average_order_value", average_order_value)
    cogs = _finite("cost_of_goods", cost_of_goods)
    other = _finite("other_variable_cost_per_order", other_variable_cost_per_order)
    contribution = aov - cogs - other
    if contribution <= 0:
        raise ValueError(
            "cost_of_goods + other_variable_cost_per_order must be lower than "
            f"average_order_value, got {cogs + other} against {aov}"
        )
    return aov / contribution


def cpa_for_target_roas(target_roas: float, average_order_value: float) -> float:
    """The CPA that lands exactly on ``target_roas``.

    >>> cpa_for_target_roas(4, 60)
    15.0
    """
    return _positive("average_order_value", average_order_value) / _positive(
        "target_roas", target_roas
    )


def target_cpa(
    average_order_value: float,
    contribution_margin_rate: float,
    target_profit_margin_rate: float = 0.0,
) -> float:
    """The highest CPA that still leaves the profit margin you want.

    With the default ``target_profit_margin_rate=0`` this is the break-even CPA
    (AOV x contribution margin). Raise it to hold back a share of revenue as
    profit before paying for media.

    >>> round(target_cpa(60, 0.40), 2)          # break even
    24.0
    >>> round(target_cpa(60, 0.40, 0.10), 2)    # keep 10% of revenue as profit
    18.0
    """
    aov = _positive("average_order_value", average_order_value)
    cmr = _rate("contribution_margin_rate", contribution_margin_rate)
    target = _finite("target_profit_margin_rate", target_profit_margin_rate)
    if target < 0:
        raise ValueError(f"target_profit_margin_rate must be 0 or more, got {target}")
    if target >= cmr:
        raise ValueError(
            "target_profit_margin_rate must be lower than contribution_margin_rate, "
            f"got {target} against {cmr}"
        )
    return aov * (cmr - target)


# --------------------------------------------------------------------------
# efficiency ratios
# --------------------------------------------------------------------------
def incremental_roas(incremental_revenue: float, ad_spend: float) -> float:
    """ROAS measured only on revenue the ads actually caused.

    Use this instead of platform-reported ROAS when you have a holdout, a geo
    test or a pre/post comparison.

    >>> incremental_roas(12000, 4000)
    3.0
    """
    return _finite("incremental_revenue", incremental_revenue) / _positive(
        "ad_spend", ad_spend
    )


def ltv_cac_ratio(lifetime_value: float, cac: float) -> float:
    """Lifetime value divided by customer acquisition cost.

    >>> ltv_cac_ratio(180, 60)
    3.0
    """
    return _finite("lifetime_value", lifetime_value) / _positive("cac", cac)


def payback_months(cac: float, monthly_gross_profit_per_customer: float) -> float:
    """Months of gross profit needed to earn back the acquisition cost.

    For subscription and repeat-purchase businesses this matters more than the
    LTV:CAC ratio, because it is cash you have to fund up front.

    >>> payback_months(60, 20)
    3.0
    """
    return _positive("cac", cac) / _positive(
        "monthly_gross_profit_per_customer", monthly_gross_profit_per_customer
    )


# --------------------------------------------------------------------------
# test sizing
# --------------------------------------------------------------------------
def sample_size_for_ad_test(
    baseline_rate: float,
    min_detectable_effect: float,
    *,
    alpha: float = 0.05,
    power: float = 0.80,
    relative: bool = True,
) -> SampleSize:
    """Visitors per variant for a two-variant conversion test.

    ``baseline_rate`` is the current conversion rate of the thing you are
    testing (0.03 for 3%). ``min_detectable_effect`` is the smallest change you
    care about: with ``relative=True`` (default) 0.20 means "a 20% relative
    lift, from 3.0% to 3.6%"; with ``relative=False`` it is an absolute
    difference, 0.006 for the same test.

    ``alpha`` is the false-positive rate (two-sided) and ``power`` is 1 minus
    the false-negative rate. The formula is the standard two-proportion normal
    approximation, so treat the answer as a planning floor: tiny baselines and
    heavy-tailed revenue per visitor need more, not less.

    >>> result = sample_size_for_ad_test(0.03, 0.20)
    >>> result.per_variant
    13914
    >>> result.total
    27828
    """
    p1 = _rate("baseline_rate", baseline_rate)
    mde = _finite("min_detectable_effect", min_detectable_effect)
    alpha = _finite("alpha", alpha)
    power = _finite("power", power)

    if not 0 < alpha < 1:
        raise ValueError(f"alpha must be between 0 and 1, got {alpha}")
    if not 0 < power < 1:
        raise ValueError(f"power must be between 0 and 1, got {power}")

    p2 = p1 * (1.0 + mde) if relative else p1 + mde
    if not 0 < p2 < 1:
        raise ValueError(
            "min_detectable_effect produces an impossible treatment rate: "
            f"baseline {p1} becomes {p2}"
        )
    if not relative and mde == 0:
        raise ValueError("min_detectable_effect must not be 0")
    if relative and mde == 0:
        raise ValueError("min_detectable_effect must not be 0")

    z_alpha = _NORMAL.inv_cdf(1.0 - alpha / 2.0)
    z_power = _NORMAL.inv_cdf(power)
    p_bar = (p1 + p2) / 2.0
    delta = abs(p2 - p1)

    numerator = (
        z_alpha * math.sqrt(2.0 * p_bar * (1.0 - p_bar))
        + z_power * math.sqrt(p1 * (1.0 - p1) + p2 * (1.0 - p2))
    ) ** 2
    exact = numerator / (delta * delta)
    per_variant = math.ceil(exact)

    return SampleSize(
        per_variant=per_variant,
        total=per_variant * 2,
        per_variant_exact=exact,
        baseline_rate=p1,
        treatment_rate=p2,
        absolute_lift=p2 - p1,
        relative_lift=(p2 - p1) / p1,
        alpha=alpha,
        power=power,
    )


def sample_duration_days(
    per_variant_sample_size: float, daily_traffic_per_variant: float
) -> int:
    """Whole days needed to fill one variant at a given daily traffic level.

    >>> sample_duration_days(13914, 2000)
    7
    """
    sample = _positive("per_variant_sample_size", per_variant_sample_size)
    traffic = _positive("daily_traffic_per_variant", daily_traffic_per_variant)
    return math.ceil(sample / traffic)


# --------------------------------------------------------------------------
# budget vs. cost cap
# --------------------------------------------------------------------------
def cost_cap_sufficiency_check(
    target_cost_per_result: float,
    daily_budget: float,
    *,
    results_per_week_needed: float = 50.0,
) -> CostCapCheck:
    """Does this daily budget deliver enough results at a cost cap bid?

    Ad platforms that optimise with a cost cap (Meta's "cost per result goal",
    Google's target CPA) need a steady flow of results to learn. Meta documents
    50 optimisation events per ad set per week to leave the learning phase; that
    is the default here because it is the threshold most e-commerce accounts
    are measured against, and it is a parameter so you can use your own.

    ``sufficient`` answers only one thing: at the target cost per result, can
    this budget buy that many results in a week? It says nothing about whether
    the cost cap itself is realistic for your funnel — for that, compare
    ``target_cost_per_result`` with :func:`target_cpa`.

    >>> check = cost_cap_sufficiency_check(15, 300)
    >>> check.sufficient
    True
    >>> round(check.required_daily_budget, 2)
    107.14
    >>> round(check.projected_results_per_week, 1)
    140.0
    """
    cost = _positive("target_cost_per_result", target_cost_per_result)
    budget = _positive("daily_budget", daily_budget)
    needed = _positive("results_per_week_needed", results_per_week_needed)

    required_daily = cost * needed / 7.0
    projected_weekly = budget / cost * 7.0

    return CostCapCheck(
        sufficient=budget >= required_daily,
        required_daily_budget=required_daily,
        daily_budget=budget,
        projected_results_per_week=projected_weekly,
        results_per_week_needed=needed,
        shortfall_daily=max(0.0, required_daily - budget),
        headroom_daily=max(0.0, budget - required_daily),
    )
