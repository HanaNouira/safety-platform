"""
Safety Context Service
Centralized shared context between AI Risk Analysis and AI Chatbot.
Provides structured barrier state, checklist intelligence, deviation history,
and Bowtie global risk for use in prompts and responses.
"""

from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any


@dataclass
class ChecklistItemContext:
    item_id: Optional[int]
    description: str
    checked: bool
    is_critical: bool = False  # determined by position and keyword analysis


@dataclass
class DeviationContext:
    deviation_id: Optional[int]
    work_order: str
    unit: str
    risk: str
    lopc_barrier: str


@dataclass
class AssessmentHistory:
    timestamp: str
    risk_percentage: float
    color_code: str
    barrier_status: str
    trend: str  # IMPROVING / STABLE / DETERIORATING


@dataclass
class SafetyContext:
    # Barrier identity
    barrier_id: Optional[int] = None
    barrier_name: str = ""
    barrier_type: str = ""  # PREVENTIVE or MITIGATION

    # Site context
    site_name: str = ""

    # Current risk state
    barrier_risk: float = 0.0
    barrier_color: str = "GREEN"
    barrier_status: str = "HEALTHY"

    # Checklist intelligence
    checklist_items: List[ChecklistItemContext] = field(default_factory=list)
    failed_critical_items: List[str] = field(default_factory=list)
    verified_count: int = 0
    total_count: int = 0
    completion_rate: float = 0.0

    # Deviations
    recent_deviations: List[DeviationContext] = field(default_factory=list)
    high_risk_deviations: List[str] = field(default_factory=list)

    # Historical intelligence
    historical_assessments: List[AssessmentHistory] = field(default_factory=list)
    trend: str = "STABLE"  # IMPROVING / STABLE / DETERIORATING

    # Bowtie global context
    global_bowtie_risk: float = 0.0
    all_barriers: List[Dict[str, Any]] = field(default_factory=list)
    weakest_barrier: str = ""
    critical_barriers: List[str] = field(default_factory=list)

    # AI results
    recommendations: List[str] = field(default_factory=list)
    predictions: List[str] = field(default_factory=list)
    confidence_score: float = 0.0


# ── Critical item detection ──────────────────────────────────────────────────

CRITICAL_KEYWORDS = [
    "esd", "shutdown", "relief valve", "pressure", "detector", "gas",
    "alarm", "interlock", "proof test", "calibrat", "leak", "seal",
    "valve", "sensor", "trip", "emergency", "fire", "explosion",
    "containment", "isolation", "vent", "blowdown", "safety",
    "sil", "sis", "lopc", "hydrocarbon", "ignition"
]


def _is_critical(description: str) -> bool:
    desc_lower = description.lower()
    return any(kw in desc_lower for kw in CRITICAL_KEYWORDS)


def _compute_trend(history: list) -> str:
    if len(history) < 2:
        return "STABLE"
    recent = history[-1].get("risk_percentage", 50)
    previous = history[-2].get("risk_percentage", 50)
    delta = recent - previous
    if delta > 10:
        return "DETERIORATING"
    elif delta < -10:
        return "IMPROVING"
    return "STABLE"


def _map_status(color: str, risk: float) -> str:
    if color == "RED" or risk >= 61:
        return "DEFECTIVE"
    elif color == "AMBER" or risk >= 31:
        return "PARTIALLY FUNCTIONAL"
    return "EFFECTIVE"


# ── Builder ──────────────────────────────────────────────────────────────────

def build_safety_context(
    barrier_id: Optional[int] = None,
    barrier_name: str = "",
    barrier_type: str = "PREVENTIVE",
    checklist_items: list = None,
    deviations: list = None,
    all_barriers: list = None,
    historical_assessments: list = None,
    current_risk: float = 0.0,
    current_color: str = "GREEN",
    recommendations: list = None,
    predictions: list = None,
    confidence_score: float = 0.0,
    global_bowtie_risk: float = 0.0,
    site_name: str = "",
) -> SafetyContext:
    """Build a complete SafetyContext from raw data."""

    ctx = SafetyContext()
    ctx.barrier_id = barrier_id
    ctx.barrier_name = barrier_name
    ctx.barrier_type = barrier_type
    ctx.site_name = site_name
    ctx.barrier_risk = current_risk
    ctx.barrier_color = current_color
    ctx.barrier_status = _map_status(current_color, current_risk)
    ctx.global_bowtie_risk = global_bowtie_risk
    ctx.recommendations = recommendations or []
    ctx.predictions = predictions or []
    ctx.confidence_score = confidence_score

    # Process checklist
    items = checklist_items or []
    ctx.total_count = len(items)
    ctx.verified_count = sum(1 for i in items if i.get("checked"))
    ctx.completion_rate = (ctx.verified_count / ctx.total_count * 100) if ctx.total_count > 0 else 0

    ctx.checklist_items = [
        ChecklistItemContext(
            item_id=i.get("itemId"),
            description=i.get("descriptionC") or i.get("description", ""),
            checked=bool(i.get("checked")),
            is_critical=_is_critical(i.get("descriptionC") or i.get("description", ""))
        )
        for i in items
    ]

    ctx.failed_critical_items = [
        item.description
        for item in ctx.checklist_items
        if not item.checked and item.is_critical
    ]

    # Process deviations
    devs = deviations or []
    ctx.recent_deviations = [
        DeviationContext(
            deviation_id=d.get("deviationId"),
            work_order=d.get("workOrderNotExecuted", "N/A"),
            unit=d.get("unit", "N/A"),
            risk=d.get("risk", "N/A"),
            lopc_barrier=d.get("loPCBarrier", "N/A")
        )
        for d in devs
    ]
    ctx.high_risk_deviations = [
        d.work_order for d in ctx.recent_deviations
        if d.risk.upper() in ("HIGH", "CRITICAL", "ÉLEVÉ", "CRITIQUE")
    ]

    # Process all barriers for Bowtie context
    barriers = all_barriers or []
    ctx.all_barriers = barriers
    red_barriers = [b for b in barriers if b.get("colorCode") == "RED"]
    ctx.critical_barriers = [b.get("name", "") for b in red_barriers]
    if barriers:
        worst = max(barriers, key=lambda b: b.get("riskPercentage", 0))
        ctx.weakest_barrier = worst.get("name", "")

    # Historical trend
    history = historical_assessments or []
    ctx.historical_assessments = [
        AssessmentHistory(
            timestamp=h.get("timestamp", ""),
            risk_percentage=h.get("risk_percentage", 50),
            color_code=h.get("color_code", "AMBER"),
            barrier_status=_map_status(h.get("color_code", "AMBER"), h.get("risk_percentage", 50)),
            trend=""
        )
        for h in history
    ]
    ctx.trend = _compute_trend(history)

    return ctx


# ── Prompt serializer ─────────────────────────────────────────────────────────

def context_to_prompt_block(ctx: SafetyContext) -> str:
    """Convert SafetyContext to a structured prompt block for LLM injection."""

    lines = [
        "\n=== REAL-TIME SAFETY CONTEXT ===",
        f"Barrier: {ctx.barrier_name} | Type: {ctx.barrier_type}",
        f"Current Risk: {ctx.barrier_risk:.0f}% | Color: {ctx.barrier_color} | Status: {ctx.barrier_status}",
        f"Checklist: {ctx.verified_count}/{ctx.total_count} verified ({ctx.completion_rate:.0f}%)",
        f"Trend: {ctx.trend} | Global Bowtie Risk: {ctx.global_bowtie_risk:.0f}%",
    ]

    if ctx.failed_critical_items:
        lines.append(f"\nCRITICAL UNVERIFIED CONTROLS ({len(ctx.failed_critical_items)}):")
        for item in ctx.failed_critical_items:
            lines.append(f"  ⚠ {item}")

    unverified_non_critical = [
        item.description for item in ctx.checklist_items
        if not item.checked and not item.is_critical
    ]
    if unverified_non_critical:
        lines.append(f"\nOTHER UNVERIFIED ITEMS ({len(unverified_non_critical)}):")
        for item in unverified_non_critical[:5]:
            lines.append(f"  ○ {item}")

    if ctx.recent_deviations:
        lines.append(f"\nACTIVE DEVIATIONS ({len(ctx.recent_deviations)}):")
        for dev in ctx.recent_deviations[:3]:
            lines.append(f"  • WO: {dev.work_order} | Risk: {dev.risk} | Unit: {dev.unit}")

    if ctx.critical_barriers:
        lines.append(f"\nOTHER CRITICAL BARRIERS IN BOWTIE: {', '.join(ctx.critical_barriers)}")

    if ctx.weakest_barrier and ctx.weakest_barrier != ctx.barrier_name:
        lines.append(f"Weakest barrier in Bowtie: {ctx.weakest_barrier}")

    if ctx.recommendations:
        lines.append("\nLATEST AI RECOMMENDATIONS:")
        for i, rec in enumerate(ctx.recommendations[:3], 1):
            lines.append(f"  {i}. {rec}")

    if ctx.trend == "DETERIORATING":
        lines.append("\n⚠ WARNING: This barrier is on a DETERIORATING trend.")

    lines.append("=== END SAFETY CONTEXT ===\n")
    return "\n".join(lines)


def context_to_dict(ctx: SafetyContext) -> dict:
    """Serialize SafetyContext to dict for API responses."""
    return {
        "barrierId": ctx.barrier_id,
        "barrierName": ctx.barrier_name,
        "barrierType": ctx.barrier_type,
        "barrierRisk": ctx.barrier_risk,
        "barrierColor": ctx.barrier_color,
        "barrierStatus": ctx.barrier_status,
        "verifiedCount": ctx.verified_count,
        "totalCount": ctx.total_count,
        "completionRate": round(ctx.completion_rate, 1),
        "failedCriticalItems": ctx.failed_critical_items,
        "highRiskDeviations": ctx.high_risk_deviations,
        "trend": ctx.trend,
        "globalBowtieRisk": ctx.global_bowtie_risk,
        "criticalBarriers": ctx.critical_barriers,
        "weakestBarrier": ctx.weakest_barrier,
        "recommendations": ctx.recommendations,
        "predictions": ctx.predictions,
        "confidenceScore": ctx.confidence_score,
    }
