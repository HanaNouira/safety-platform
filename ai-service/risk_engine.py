"""
APO AI Risk Analysis Engine
- RAG-powered (retrieves relevant safety standards before analysis)
- Structured JSON output
- Professional barrier states: HEALTHY / DEGRADED / FAILED
- 8-section expert assessment
- Confidence scoring
- Degradation trend detection
- Uses groq_client for resilient LLM calls
"""

import json
import re
import logging
from ai_client import complete_for_analysis, complete_for_extraction
from safety_context import build_safety_context, context_to_prompt_block

logger = logging.getLogger(__name__)

# ── System prompt ─────────────────────────────────────────────────────────────

ANALYSIS_SYSTEM = """You are a senior process safety engineer with 20+ years of experience in:
- LOPC prevention and Bowtie risk methodology
- Barrier integrity management in oil & gas and chemical industries
- IEC 61511, API RP 14C, CCPS Process Safety guidelines
- SIL/SIS assessment, proof testing, and maintenance standards

STRICT RULES:
1. Never repeat input data verbatim
2. Never give generic safety advice — be specific to this barrier and these exact gaps
3. Analyze each checklist item individually — explain the failure pathway it creates
4. Quantify risk where possible (percentages, frequencies, SIL levels)
5. Reference standards naturally: "Per IEC 61511-1 Clause 11.9, proof testing intervals..."
6. Differentiate DEGRADED (partial) from FAILED (complete) barrier states
7. Use professional vocabulary: PFD, SIL, ESD, LOPC, proof test, demand rate, etc.
8. Write in clear technical paragraphs — no bullet points, no JSON in text sections"""


# ── RAG retrieval for risk analysis ──────────────────────────────────────────

def _get_rag_context_for_analysis(barrier_name: str, checklist_items: list) -> str:
    """Retrieve relevant safety standard passages for this barrier analysis."""
    try:
        from rag import search, has_documents
        if not has_documents():
            return ""

        # Build a targeted query from barrier name + failed items
        failed = [
            i.get("descriptionC") or i.get("description", "")
            for i in checklist_items if not i.get("checked")
        ]
        query = f"{barrier_name} safety integrity {' '.join(failed[:3])}"
        results = search(query, top_k=2)

        if not results:
            return ""

        context = "\n=== RELEVANT SAFETY STANDARDS (from indexed documents) ===\n"
        for i, r in enumerate(results, 1):
            context += f"\n[Ref {i} — Page {r['page_num']} of '{r['doc_name']}']:\n{r['text'].strip()}\n"
        context += "\n=== END REFERENCES ===\n"
        context += "Cite these references naturally in your analysis where applicable.\n"
        return context

    except Exception as e:
        logger.warning(f"[risk_engine] RAG failed: {e}")
        return ""


# ── Prompt builder ────────────────────────────────────────────────────────────

def _build_analysis_prompt(
    barrier_name: str,
    barrier_type: str,
    checklist_items: list,
    deviations: list,
    all_barriers: list = None,
    rag_context: str = "",
) -> str:

    # Build safety context for structured data
    ctx = build_safety_context(
        barrier_name=barrier_name,
        barrier_type=barrier_type,
        checklist_items=checklist_items,
        deviations=deviations,
        all_barriers=all_barriers or [],
    )

    total = ctx.total_count
    verified = ctx.verified_count
    barrier_role = (
        "prevents the top event (LOPC) from occurring"
        if barrier_type == "PREVENTIVE"
        else "limits consequences after the top event (LOPC) occurs"
    )

    # Format checklist
    checklist_text = ""
    for i, item in enumerate(ctx.checklist_items, 1):
        status = "VERIFIED" if item.checked else "NOT VERIFIED"
        critical = " [CRITICAL CONTROL]" if item.is_critical else ""
        checklist_text += f"  {i}. [{status}]{critical} {item.description}\n"

    # Format Bowtie context
    bowtie_context = ""
    if all_barriers:
        preventive = [b for b in all_barriers if b.get("type") == "PREVENTIVE"]
        mitigation = [b for b in all_barriers if b.get("type") == "MITIGATION"]
        bowtie_context = "\nOTHER BARRIERS IN THE BOWTIE:\n"
        bowtie_context += "  PREVENTIVE barriers:\n"
        for b in preventive:
            bowtie_context += f"    - {b['name']}: {b.get('status','?')} | {b.get('colorCode','?')} | {b.get('riskPercentage',0):.0f}%\n"
        bowtie_context += "  MITIGATION barriers:\n"
        for b in mitigation:
            bowtie_context += f"    - {b['name']}: {b.get('status','?')} | {b.get('colorCode','?')} | {b.get('riskPercentage',0):.0f}%\n"
        red_count = sum(1 for b in all_barriers if b.get("colorCode") == "RED")
        bowtie_context += f"\n  Bowtie health: {red_count} RED barrier(s), {len(ctx.critical_barriers)} critical\n"

    prompt = f"""Perform a formal barrier integrity assessment for the following barrier.

BARRIER: {barrier_name}
TYPE: {barrier_type} — {barrier_role}
CHECKLIST: {verified} verified / {total} total ({ctx.completion_rate:.0f}% complete)
CRITICAL UNVERIFIED CONTROLS: {len(ctx.failed_critical_items)}
BARRIER STATUS (preliminary): {ctx.barrier_status}

CHECKLIST ITEMS:
{checklist_text}
{bowtie_context}
{rag_context}
Write a deep, technical, expert-level safety assessment using EXACTLY these eight sections:

RISK ASSESSMENT
State the risk percentage (0-100) and color (GREEN ≤30%, AMBER 31-60%, RED ≥61%). Determine barrier state: EFFECTIVE (all critical controls verified), PARTIALLY FUNCTIONAL (some critical protections weakened), or DEFECTIVE (barrier cannot reliably perform its function). Summarize the overall integrity situation in 2-3 sentences.

JUSTIFICATION OF RISK PERCENTAGE
Explain step-by-step how you arrived at the risk percentage. Consider: ratio and criticality of unverified items, barrier type (preventive vs mitigation), interdependencies between gaps, compensating factors from verified items. Be specific and quantitative.

COLOR CLASSIFICATION EXPLANATION
Explain why this specific color was chosen. State the threshold logic. Link the color directly to the actual situation and barrier state.

BARRIER WEAKNESS ANALYSIS
Analyze each checklist item individually. For each UNVERIFIED item: explain the specific technical failure pathway it creates and what real-world scenario could result. For VERIFIED items: explain what protection they provide. Identify interdependencies between gaps.

HUMAN FACTORS
Analyze human reliability aspects: verification gaps, alarm response capability, maintenance oversight failures. Explain how these increase or reduce the overall risk.

BOWTIE IMPACT AND INTERDEPENDENCIES
Using the other barriers data provided, analyze how the current state of THIS barrier affects the overall Bowtie. Identify which other barriers are now under increased pressure. Name specific barriers. Quantify the cascading risk increase where possible.

PREDICTIONS AND ESCALATION SCENARIOS
Provide 3 concrete predictions:
1. Short-term (next 30 days if nothing changes): most likely incident or near-miss scenario
2. Medium-term escalation: if unverified items remain AND another barrier degrades, realistic worst-case scenario
3. LOPC probability assessment: given ALL barriers, estimate probability of Loss of Primary Containment

DETAILED RECOMMENDATIONS
Provide exactly 4 recommendations using this exact format:
CRITICAL: [what must be done immediately today]
HIGH: [what must be done within 48 hours]
MEDIUM: [what must be done within 2 weeks]
LOW: [what is recommended within next maintenance cycle]
For each: state specifically what must be done, why it is needed, and what happens if NOT implemented.

Rules:
- Do NOT repeat checklist items verbatim
- Write in clear professional paragraphs
- Be specific to this barrier and these exact gaps
- Reference other barriers by name when discussing interdependencies
- If RAG references are available, cite them naturally"""

    return prompt


# ── Score extraction ──────────────────────────────────────────────────────────

def _extract_structured_output(analysis_text: str, barrier_name: str) -> dict:
    """Extract structured JSON from analysis text using a second LLM call."""

    prompt = f"""Based on this safety analysis for barrier "{barrier_name}", extract structured data.

Analysis excerpt:
{analysis_text[:1200]}

Respond with ONLY this JSON, nothing else:
{{
  "risk_percentage": <integer 0-100>,
  "color_code": "<GREEN or AMBER or RED>",
  "barrier_status": "<EFFECTIVE or PARTIALLY FUNCTIONAL or DEFECTIVE>",
  "confidence_score": <integer 0-100>,
  "trend": "<IMPROVING or STABLE or DETERIORATING>"
}}"""

    try:
        r = complete_for_extraction(
            messages=[
                {"role": "system", "content": "Extract numbers from text. Respond only with valid JSON."},
                {"role": "user", "content": prompt}
            ],
        )
        raw = r.response.choices[0].message.content.strip()
        raw = re.sub(r"```[a-z]*", "", raw).replace("```", "").strip()
        data = json.loads(raw)

        risk = max(0, min(100, int(data.get("risk_percentage", 50))))
        color = "GREEN" if risk <= 30 else "AMBER" if risk <= 60 else "RED"
        status = data.get("barrier_status", "PARTIALLY FUNCTIONAL")
        if status not in ("EFFECTIVE", "PARTIALLY FUNCTIONAL", "DEFECTIVE"):
            status = "EFFECTIVE" if risk <= 30 else "PARTIALLY FUNCTIONAL" if risk <= 60 else "DEFECTIVE"

        return {
            "risk_percentage": risk,
            "color_code": color,
            "barrier_status": status,
            "confidence_score": int(data.get("confidence_score", 75)),
            "trend": data.get("trend", "STABLE"),
        }

    except Exception as e:
        logger.warning(f"[risk_engine] Structured extraction failed: {e}")
        # Fallback: regex parse
        match = re.search(r"\b(\d{1,3})\s*%", analysis_text)
        risk = max(0, min(100, int(match.group(1)))) if match else 50
        color = "GREEN" if risk <= 30 else "AMBER" if risk <= 60 else "RED"
        status = "EFFECTIVE" if risk <= 30 else "PARTIALLY FUNCTIONAL" if risk <= 60 else "DEFECTIVE"
        return {
            "risk_percentage": risk,
            "color_code": color,
            "barrier_status": status,
            "confidence_score": 60,
            "trend": "STABLE",
        }


def _extract_recommendations(text: str) -> list:
    """Extract the 3 recommendations from analysis text."""
    section_match = re.search(
        r"DETAILED RECOMMENDATIONS\s*\n([\s\S]+?)(?:\n[A-Z][A-Z\s]+\n|$)",
        text, re.IGNORECASE
    )
    section = section_match.group(1) if section_match else text

    # Try to find CRITICAL/HIGH/MEDIUM labeled recommendations
    labeled = re.findall(
        r"(CRITICAL|HIGH|MEDIUM)\s*:\s*(.+?)(?=(?:CRITICAL|HIGH|MEDIUM)|\Z)",
        section, re.DOTALL | re.IGNORECASE
    )
    if labeled:
        return [f"{priority.upper()}: {rec.strip().replace(chr(10), ' ')[:300]}"
                for priority, rec in labeled[:4]]

    # Fallback: numbered items
    items = re.findall(r"(?:^|\n)\s*\d+[\.\)]\s+(.+?)(?=\n\s*\d+[\.\)]|\Z)", section, re.DOTALL)
    recs = [item.strip().replace("\n", " ")[:300] for item in items if item.strip()]
    if recs:
        return recs[:3]

    return [
        "CRITICAL: Review all unverified critical checklist items with the responsible engineer immediately.",
        "HIGH: Escalate unverified safety controls to the safety team for assessment within 48 hours.",
        "MEDIUM: Schedule a formal barrier effectiveness review before next operational cycle.",
    ]


# ── Main analysis function ────────────────────────────────────────────────────

def analyze_barrier_risk(
    barrier_name: str,
    barrier_type: str,
    checklist_items: list,
    deviations: list,
    document_context: str = "",
    all_barriers: list = None,
) -> dict:
    """
    Full barrier risk analysis.
    Returns structured dict with risk_percentage, color_code, barrier_status,
    confidence_score, trend, explanation, recommendations.
    """

    # Get RAG context
    rag_context = _get_rag_context_for_analysis(barrier_name, checklist_items)

    # Build prompt
    prompt = _build_analysis_prompt(
        barrier_name=barrier_name,
        barrier_type=barrier_type,
        checklist_items=checklist_items,
        deviations=deviations,
        all_barriers=all_barriers,
        rag_context=rag_context,
    )

    try:
        response = complete_for_analysis(
            messages=[
                {"role": "system", "content": ANALYSIS_SYSTEM},
                {"role": "user", "content": prompt}
            ],
            max_tokens=2000,
        )
        analysis_text = response.response.choices[0].message.content.strip()
        logger.info(f"[risk_engine] Analysis length: {len(analysis_text)} chars | model={response.model_used} fallback={response.fallback_used}")

        # Extract structured output
        structured = _extract_structured_output(analysis_text, barrier_name)
        recs = _extract_recommendations(analysis_text)

        # Apply confidence penalty if fallback was used
        confidence = structured["confidence_score"] - response.confidence_penalty

        return {
            "risk_percentage": structured["risk_percentage"],
            "color_code": structured["color_code"],
            "barrier_status": structured["barrier_status"],
            "confidence_score": max(0, confidence),
            "trend": structured["trend"],
            "explanation": analysis_text,
            "recommendations": recs,
            "model_used": response.model_used,
            "fallback_used": response.fallback_used,
        }

    except Exception as e:
        logger.error(f"[risk_engine] ERROR: {e}")
        return {
            "risk_percentage": 50,
            "color_code": "AMBER",
            "barrier_status": "PARTIALLY FUNCTIONAL",
            "confidence_score": 0,
            "trend": "STABLE",
            "explanation": f"Analysis could not be completed. Error: {str(e)}",
            "recommendations": [
                "CRITICAL PRIORITY: Manually review all unverified checklist items with the responsible engineer.",
                "HIGH PRIORITY: Escalate unverified safety controls to the safety team for immediate assessment.",
                "MEDIUM PRIORITY: Schedule a formal barrier effectiveness review before next operational cycle.",
            ],
        }


# ── Global Bowtie risk ────────────────────────────────────────────────────────

def calculate_global_risk(barrier_results: list) -> dict:
    if not barrier_results:
        return {
            "global_risk_percentage": 0,
            "global_color_code": "GREEN",
            "summary": "No barriers assessed.",
            "preventive_risk": 0,
            "mitigation_risk": 0,
        }

    preventive = [b for b in barrier_results if b.get("barrier_type") == "PREVENTIVE"]
    mitigation  = [b for b in barrier_results if b.get("barrier_type") == "MITIGATION"]

    prev_avg = sum(b["risk_percentage"] for b in preventive) / len(preventive) if preventive else 0
    mit_avg  = sum(b["risk_percentage"] for b in mitigation) / len(mitigation) if mitigation else 0

    global_risk = prev_avg * 0.65 + mit_avg * 0.35

    # Any RED barrier forces global risk to at least 61%
    if any(b.get("color_code") == "RED" for b in barrier_results):
        global_risk = max(global_risk, 61)

    color = "GREEN" if global_risk <= 30 else "AMBER" if global_risk <= 60 else "RED"
    red_count   = sum(1 for b in barrier_results if b.get("color_code") == "RED")
    amber_count = sum(1 for b in barrier_results if b.get("color_code") == "AMBER")

    # Identify weakest barrier
    weakest = max(barrier_results, key=lambda b: b.get("risk_percentage", 0), default=None)
    weakest_name = weakest.get("barrier_name", "") if weakest else ""

    return {
        "global_risk_percentage": round(global_risk, 1),
        "global_color_code": color,
        "summary": (
            f"Global LOPC risk: {global_risk:.1f}% ({color}). "
            f"{red_count} barrier(s) FAILED, {amber_count} DEGRADED. "
            f"Preventive layer: {prev_avg:.1f}% | Mitigation layer: {mit_avg:.1f}%. "
            f"Weakest barrier: {weakest_name}."
        ),
        "preventive_risk": round(prev_avg, 1),
        "mitigation_risk": round(mit_avg, 1),
        "weakest_barrier": weakest_name,
        "critical_barrier_count": red_count,
    }
