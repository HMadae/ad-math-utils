"""Tests for ad_math_utils.

Run from the repository root:

    cd python && python3 -m pytest -q
"""

import math

import pytest

from ad_math_utils import (
    CostCapCheck,
    SampleSize,
    break_even_roas,
    break_even_roas_from_margin,
    cost_cap_sufficiency_check,
    cpa_for_target_roas,
    incremental_roas,
    ltv_cac_ratio,
    payback_months,
    sample_size_for_ad_test,
    target_cpa,
    sample_duration_days,
)


class TestBreakEvenRoas:
    def test_forty_percent_margin(self):
        assert break_even_roas(0.40) == pytest.approx(2.5)

    def test_hundred_percent_margin(self):
        assert break_even_roas(1.0) == pytest.approx(1.0)

    def test_from_margin(self):
        assert break_even_roas_from_margin(60, 30, 6) == pytest.approx(2.5)

    def test_from_margin_without_other_costs(self):
        assert break_even_roas_from_margin(50, 20) == pytest.approx(50 / 30)

    @pytest.mark.parametrize("rate", [0, -0.1, 1.2])
    def test_rejects_out_of_range_rate(self, rate):
        with pytest.raises(ValueError):
            break_even_roas(rate)

    def test_rejects_non_number(self):
        with pytest.raises(TypeError):
            break_even_roas("0.4")  # type: ignore[arg-type]

    def test_rejects_costs_above_revenue(self):
        with pytest.raises(ValueError):
            break_even_roas_from_margin(40, 40)


class TestTargetCpa:
    def test_break_even_cpa(self):
        assert target_cpa(60, 0.40) == pytest.approx(24.0)

    def test_cpa_with_profit_target(self):
        assert target_cpa(60, 0.40, 0.10) == pytest.approx(18.0)

    def test_profit_target_equal_to_margin_leaves_nothing(self):
        with pytest.raises(ValueError):
            target_cpa(60, 0.40, 0.40)

    def test_negative_profit_target_rejected(self):
        with pytest.raises(ValueError):
            target_cpa(60, 0.40, -0.05)

    def test_cpa_for_target_roas(self):
        assert cpa_for_target_roas(4, 60) == pytest.approx(15.0)

    def test_cpa_for_target_roas_rejects_zero(self):
        with pytest.raises(ValueError):
            cpa_for_target_roas(0, 60)


class TestEfficiencyRatios:
    def test_incremental_roas(self):
        assert incremental_roas(12000, 4000) == pytest.approx(3.0)

    def test_incremental_roas_rejects_zero_spend(self):
        with pytest.raises(ValueError):
            incremental_roas(12000, 0)

    def test_ltv_cac_ratio(self):
        assert ltv_cac_ratio(180, 60) == pytest.approx(3.0)

    def test_payback_months(self):
        assert payback_months(60, 20) == pytest.approx(3.0)

    def test_negative_revenue_allowed_for_incrementality(self):
        # A holdout can show a negative incremental result; the ratio is still valid.
        assert incremental_roas(-500, 1000) == pytest.approx(-0.5)


class TestSampleSize:
    def test_three_percent_baseline_twenty_percent_lift(self):
        result = sample_size_for_ad_test(0.03, 0.20)
        assert isinstance(result, SampleSize)
        assert result.per_variant == 13914
        assert result.total == 27828
        assert result.treatment_rate == pytest.approx(0.036)
        assert result.absolute_lift == pytest.approx(0.006)
        assert result.relative_lift == pytest.approx(0.20)

    def test_relative_and_absolute_forms_agree(self):
        relative = sample_size_for_ad_test(0.03, 0.20, relative=True)
        absolute = sample_size_for_ad_test(0.03, 0.006, relative=False)
        assert relative.per_variant == absolute.per_variant
        assert relative.treatment_rate == pytest.approx(absolute.treatment_rate)

    def test_bigger_effect_needs_fewer_people(self):
        small = sample_size_for_ad_test(0.03, 0.10)
        large = sample_size_for_ad_test(0.03, 0.50)
        assert large.per_variant < small.per_variant

    def test_more_power_needs_more_people(self):
        low = sample_size_for_ad_test(0.03, 0.20, power=0.80)
        high = sample_size_for_ad_test(0.03, 0.20, power=0.95)
        assert high.per_variant > low.per_variant

    def test_stricter_alpha_needs_more_people(self):
        loose = sample_size_for_ad_test(0.03, 0.20, alpha=0.10)
        strict = sample_size_for_ad_test(0.03, 0.20, alpha=0.01)
        assert strict.per_variant > loose.per_variant

    def test_exact_value_is_ceil_of_estimate(self):
        result = sample_size_for_ad_test(0.05, 0.15)
        assert math.ceil(result.per_variant_exact) == result.per_variant

    def test_larger_baseline_needs_fewer_people_for_same_relative_lift(self):
        low_baseline = sample_size_for_ad_test(0.01, 0.20)
        high_baseline = sample_size_for_ad_test(0.10, 0.20)
        assert high_baseline.per_variant < low_baseline.per_variant

    def test_as_dict_round_trips(self):
        result = sample_size_for_ad_test(0.03, 0.20).as_dict()
        assert result["per_variant"] == 13914
        assert result["alpha"] == pytest.approx(0.05)

    @pytest.mark.parametrize(
        "baseline,mde",
        [(0, 0.2), (1, 0.2), (0.03, 0), (0.03, -1.0), (0.9, 0.5)],
    )
    def test_rejects_impossible_inputs(self, baseline, mde):
        with pytest.raises(ValueError):
            sample_size_for_ad_test(baseline, mde)

    def test_rejects_bad_power(self):
        with pytest.raises(ValueError):
            sample_size_for_ad_test(0.03, 0.2, power=1.5)

    def test_duration_days(self):
        assert sample_duration_days(13914, 2000) == 7
        assert sample_duration_days(13914, 5000) == 3


class TestCostCap:
    def test_sufficient_budget(self):
        check = cost_cap_sufficiency_check(15, 300)
        assert isinstance(check, CostCapCheck)
        assert check.sufficient is True
        assert check.required_daily_budget == pytest.approx(15 * 50 / 7)
        assert check.projected_results_per_week == pytest.approx(140.0)
        assert check.shortfall_daily == 0
        assert check.headroom_daily == pytest.approx(300 - 15 * 50 / 7)

    def test_insufficient_budget(self):
        check = cost_cap_sufficiency_check(15, 50)
        assert check.sufficient is False
        assert check.projected_results_per_week == pytest.approx(50 / 15 * 7)
        assert check.shortfall_daily == pytest.approx(15 * 50 / 7 - 50)
        assert check.headroom_daily == 0

    def test_exactly_at_threshold_is_sufficient(self):
        cost, budget = 10, 10 * 50 / 7
        assert cost_cap_sufficiency_check(cost, budget).sufficient is True

    def test_custom_threshold(self):
        check = cost_cap_sufficiency_check(20, 100, results_per_week_needed=30)
        assert check.results_per_week_needed == pytest.approx(30)
        assert check.required_daily_budget == pytest.approx(20 * 30 / 7)
        assert check.sufficient is True

    @pytest.mark.parametrize("cost,budget", [(0, 100), (10, 0), (-5, 100)])
    def test_rejects_non_positive_inputs(self, cost, budget):
        with pytest.raises(ValueError):
            cost_cap_sufficiency_check(cost, budget)

    def test_as_dict(self):
        data = cost_cap_sufficiency_check(15, 300).as_dict()
        assert data["sufficient"] is True
        assert set(data) == {
            "sufficient",
            "required_daily_budget",
            "daily_budget",
            "projected_results_per_week",
            "results_per_week_needed",
            "shortfall_daily",
            "headroom_daily",
        }
