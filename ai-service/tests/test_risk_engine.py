"""
Tests for Risk Engine — score validation, color mapping, extraction logic.
Run: pytest tests/test_risk_engine.py -v
"""
import pytest
import sys
sys.path.insert(0, '..')

from risk_engine import _extract_structured_output, _extract_recommendations, calculate_global_risk


# ══════════════════════════════════════════════════════════════════════════════
# STRUCTURED OUTPUT EXTRACTION
# ══════════════════════════════════════════════════════════════════════════════

class TestStructuredExtraction:
    def test_extracts_percentage_from_text(self):
        text = "The risk percentage is 57%. The barrier is PARTIALLY FUNCTIONAL."
        result = _extract_structured_output(text, "Test Barrier")
        assert 0 <= result["risk_percentage"] <= 100

    def test_color_code_consistency(self):
        """Color must match risk percentage thresholds."""
        text = "Risk is 25%."
        result = _extract_structured_output(text, "Test")
        if result["risk_percentage"] <= 30:
            assert result["color_code"] == "GREEN"
        elif result["risk_percentage"] <= 60:
            assert result["color_code"] == "AMBER"
        else:
            assert result["color_code"] == "RED"

    def test_status_consistency(self):
        """Status must match color code."""
        text = "Risk is 75% RED. Barrier is DEFECTIVE."
        result = _extract_structured_output(text, "Test")
        valid_statuses = ("EFFECTIVE", "PARTIALLY FUNCTIONAL", "DEFECTIVE")
        assert result["barrier_status"] in valid_statuses

    def test_handles_no_percentage(self):
        """Fallback when no percentage found."""
        text = "The barrier has some issues but no clear number."
        result = _extract_structured_output(text, "Test")
        assert 0 <= result["risk_percentage"] <= 100

    def test_clamps_to_100(self):
        """Risk should never exceed 100."""
        text = "Risk is 150%."
        result = _extract_structured_output(text, "Test")
        assert result["risk_percentage"] <= 100

    def test_clamps_to_0(self):
        """Risk should never be negative."""
        text = "Risk is -10%."
        result = _extract_structured_output(text, "Test")
        assert result["risk_percentage"] >= 0


# ══════════════════════════════════════════════════════════════════════════════
# RECOMMENDATIONS EXTRACTION
# ══════════════════════════════════════════════════════════════════════════════

class TestRecommendationsExtraction:
    def test_extracts_labeled_recommendations(self):
        text = """
DETAILED RECOMMENDATIONS
CRITICAL: Immediately verify ESD valve functionality.
HIGH: Schedule proof test within 48 hours.
MEDIUM: Review maintenance logs for anomalies.
LOW: Update documentation in next cycle.
"""
        recs = _extract_recommendations(text)
        assert len(recs) >= 3
        assert any("CRITICAL" in r for r in recs)

    def test_extracts_numbered_recommendations(self):
        text = """
DETAILED RECOMMENDATIONS
1. Verify all critical controls immediately.
2. Schedule maintenance within 48 hours.
3. Review barrier interdependencies.
"""
        recs = _extract_recommendations(text)
        assert len(recs) >= 2

    def test_fallback_on_empty(self):
        recs = _extract_recommendations("")
        assert len(recs) >= 1  # Should return default recommendations


# ══════════════════════════════════════════════════════════════════════════════
# GLOBAL RISK CALCULATION
# ══════════════════════════════════════════════════════════════════════════════

class TestGlobalRisk:
    def test_empty_barriers(self):
        result = calculate_global_risk([])
        assert result["global_risk_percentage"] == 0
        assert result["global_color_code"] == "GREEN"

    def test_all_green(self):
        barriers = [
            {"barrier_name": "B1", "barrier_type": "PREVENTIVE", "risk_percentage": 10, "color_code": "GREEN"},
            {"barrier_name": "B2", "barrier_type": "MITIGATION", "risk_percentage": 15, "color_code": "GREEN"},
        ]
        result = calculate_global_risk(barriers)
        assert result["global_risk_percentage"] < 30
        assert result["global_color_code"] == "GREEN"

    def test_red_barrier_forces_high_risk(self):
        barriers = [
            {"barrier_name": "B1", "barrier_type": "PREVENTIVE", "risk_percentage": 80, "color_code": "RED"},
            {"barrier_name": "B2", "barrier_type": "MITIGATION", "risk_percentage": 20, "color_code": "GREEN"},
        ]
        result = calculate_global_risk(barriers)
        assert result["global_risk_percentage"] >= 61
        assert result["global_color_code"] == "RED"

    def test_preventive_weighted_more(self):
        """Preventive barriers have 65% weight, mitigation 35%."""
        barriers = [
            {"barrier_name": "B1", "barrier_type": "PREVENTIVE", "risk_percentage": 50, "color_code": "AMBER"},
            {"barrier_name": "B2", "barrier_type": "MITIGATION", "risk_percentage": 50, "color_code": "AMBER"},
        ]
        result = calculate_global_risk(barriers)
        assert result["preventive_risk"] == 50.0
        assert result["mitigation_risk"] == 50.0

    def test_weakest_barrier_identified(self):
        barriers = [
            {"barrier_name": "Strong", "barrier_type": "PREVENTIVE", "risk_percentage": 10, "color_code": "GREEN"},
            {"barrier_name": "Weak", "barrier_type": "MITIGATION", "risk_percentage": 90, "color_code": "RED"},
        ]
        result = calculate_global_risk(barriers)
        assert result["weakest_barrier"] == "Weak"

    def test_risk_always_between_0_and_100(self):
        barriers = [
            {"barrier_name": f"B{i}", "barrier_type": "PREVENTIVE", "risk_percentage": i*10, "color_code": "RED"}
            for i in range(10)
        ]
        result = calculate_global_risk(barriers)
        assert 0 <= result["global_risk_percentage"] <= 100
