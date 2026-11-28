"""
Tests for SafetyContext — barrier state, checklist intelligence, Bowtie context.
Run: pytest tests/test_safety_context.py -v
"""
import pytest
import sys
sys.path.insert(0, '..')

from safety_context import (
    build_safety_context, context_to_prompt_block, context_to_dict,
    _is_critical, _compute_trend, _map_status
)


# ══════════════════════════════════════════════════════════════════════════════
# CRITICAL ITEM DETECTION
# ══════════════════════════════════════════════════════════════════════════════

class TestCriticalDetection:
    def test_esd_is_critical(self):
        assert _is_critical("ESD valve tested and functional") is True

    def test_pressure_is_critical(self):
        assert _is_critical("Pressure relief valve calibrated") is True

    def test_gas_detector_is_critical(self):
        assert _is_critical("Gas detector proof test completed") is True

    def test_generic_item_not_critical(self):
        assert _is_critical("Documentation is up to date") is False

    def test_empty_string(self):
        assert _is_critical("") is False

    def test_case_insensitive(self):
        assert _is_critical("SHUTDOWN system verified") is True


# ══════════════════════════════════════════════════════════════════════════════
# TREND COMPUTATION
# ══════════════════════════════════════════════════════════════════════════════

class TestTrendComputation:
    def test_stable_trend(self):
        history = [{"risk_percentage": 45}, {"risk_percentage": 47}]
        assert _compute_trend(history) == "STABLE"

    def test_deteriorating_trend(self):
        history = [{"risk_percentage": 30}, {"risk_percentage": 55}]
        assert _compute_trend(history) == "DETERIORATING"

    def test_improving_trend(self):
        history = [{"risk_percentage": 70}, {"risk_percentage": 40}]
        assert _compute_trend(history) == "IMPROVING"

    def test_single_entry(self):
        assert _compute_trend([{"risk_percentage": 50}]) == "STABLE"

    def test_empty_history(self):
        assert _compute_trend([]) == "STABLE"


# ══════════════════════════════════════════════════════════════════════════════
# STATUS MAPPING
# ══════════════════════════════════════════════════════════════════════════════

class TestStatusMapping:
    def test_green_effective(self):
        assert _map_status("GREEN", 20) == "EFFECTIVE"

    def test_amber_partially_functional(self):
        assert _map_status("AMBER", 45) == "PARTIALLY FUNCTIONAL"

    def test_red_defective(self):
        assert _map_status("RED", 75) == "DEFECTIVE"

    def test_high_risk_overrides_color(self):
        assert _map_status("GREEN", 65) == "DEFECTIVE"


# ══════════════════════════════════════════════════════════════════════════════
# BUILD SAFETY CONTEXT
# ══════════════════════════════════════════════════════════════════════════════

class TestBuildSafetyContext:
    def test_basic_context(self):
        ctx = build_safety_context(
            barrier_name="Trip Systems",
            barrier_type="PREVENTIVE",
            checklist_items=[
                {"itemId": 1, "descriptionC": "ESD tested", "checked": True},
                {"itemId": 2, "descriptionC": "Docs updated", "checked": False},
            ]
        )
        assert ctx.barrier_name == "Trip Systems"
        assert ctx.barrier_type == "PREVENTIVE"
        assert ctx.total_count == 2
        assert ctx.verified_count == 1
        assert ctx.completion_rate == 50.0

    def test_empty_checklist(self):
        ctx = build_safety_context(barrier_name="Test", checklist_items=[])
        assert ctx.total_count == 0
        assert ctx.completion_rate == 0.0

    def test_all_verified(self):
        items = [{"descriptionC": f"Item {i}", "checked": True} for i in range(6)]
        ctx = build_safety_context(checklist_items=items)
        assert ctx.completion_rate == 100.0
        assert ctx.failed_critical_items == []

    def test_critical_failures_detected(self):
        items = [
            {"descriptionC": "ESD valve proof test", "checked": False},
            {"descriptionC": "Documentation review", "checked": True},
        ]
        ctx = build_safety_context(checklist_items=items)
        assert len(ctx.failed_critical_items) == 1
        assert "ESD" in ctx.failed_critical_items[0]

    def test_weakest_barrier_identified(self):
        barriers = [
            {"name": "Trip Systems", "colorCode": "GREEN", "riskPercentage": 20},
            {"name": "Fire Fighting", "colorCode": "RED", "riskPercentage": 80},
        ]
        ctx = build_safety_context(all_barriers=barriers)
        assert ctx.weakest_barrier == "Fire Fighting"
        assert "Fire Fighting" in ctx.critical_barriers

    def test_site_name_preserved(self):
        ctx = build_safety_context(site_name="HANNIBAL TERMINAL")
        assert ctx.site_name == "HANNIBAL TERMINAL"

    def test_none_inputs(self):
        ctx = build_safety_context()
        assert ctx.barrier_name == ""
        assert ctx.total_count == 0


# ══════════════════════════════════════════════════════════════════════════════
# CONTEXT SERIALIZATION
# ══════════════════════════════════════════════════════════════════════════════

class TestContextSerialization:
    def test_prompt_block_contains_barrier_name(self):
        ctx = build_safety_context(barrier_name="Shutdown Systems", current_risk=55, current_color="AMBER")
        block = context_to_prompt_block(ctx)
        assert "Shutdown Systems" in block
        assert "55%" in block
        assert "AMBER" in block

    def test_dict_serialization(self):
        ctx = build_safety_context(barrier_name="Test", current_risk=30)
        d = context_to_dict(ctx)
        assert d["barrierName"] == "Test"
        assert d["barrierRisk"] == 30
        assert "completionRate" in d
        assert "failedCriticalItems" in d
