"""Prints a short ad-math check for one e-commerce product.

    python3 examples/python_example.py

Runs straight from a clone: the two lines below put python/ on the path so the
package does not have to be installed first. Drop them once you have pip-installed it.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "python"))

from ad_math_utils import (  # noqa: E402
    break_even_roas,
    cost_cap_sufficiency_check,
    cpa_for_target_roas,
    sample_duration_days,
    sample_size_for_ad_test,
    target_cpa,
)

AOV = 58.0
COGS = 24.6
OTHER_VARIABLE = 3.2  # pick and pack, payment fee, return allowance
CONTRIBUTION_RATE = (AOV - COGS - OTHER_VARIABLE) / AOV

print(f"Order value {AOV:.2f}, contribution {CONTRIBUTION_RATE:.1%} of revenue")
print(f"Break-even ROAS              {break_even_roas(CONTRIBUTION_RATE):.2f}")
print(f"CPA at 10% profit margin     {target_cpa(AOV, CONTRIBUTION_RATE, 0.10):.2f}")
print(f"CPA that hits a 4.0 ROAS     {cpa_for_target_roas(4.0, AOV):.2f}")

test = sample_size_for_ad_test(0.026, 0.15)
print(
    f"\nA/B test on a 2.6% CVR (+15%): {test.per_variant:,} visitors per variant "
    f"({test.total:,} total), about {sample_duration_days(test.per_variant, 1750)} "
    "days at 1,750 per variant per day"
)

cap = cost_cap_sufficiency_check(13.4, 210.0)
status = "enough" if cap.sufficient else "short"
print(
    f"\nBudget 210/day at a 13.4 cost cap: {status} "
    f"({cap.projected_results_per_week:.0f} results/week, "
    f"{cap.required_daily_budget:.2f}/day needed for 50)"
)
