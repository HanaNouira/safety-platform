"""
APO AI Chatbot — Enterprise-Grade Industrial Safety Assistant
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Multilingual: auto-detects user language, responds in same language
- RAG-powered: uses uploaded documents as primary knowledge source
- Engineering-grade: professional HSSE reasoning (Bowtie, LOPC, SIL/SIS)
- Accurate citations: only real document/page references, never hallucinated
- Streaming support: phrase-level streaming for smooth UI rendering
- SafetyContext: connected to real barrier/checklist operational data
"""

import re
from ai_client import ai_stream, complete_for_chat
from safety_context import SafetyContext, context_to_prompt_block, build_safety_context


# ── Language Detection ────────────────────────────────────────────────────────

def _detect_language(text: str) -> str:
    """Detect dominant language of user message."""
    # French indicators
    fr_words = ['je', 'le', 'la', 'les', 'un', 'une', 'des', 'est', 'sont', 'dans',
                'pour', 'avec', 'sur', 'que', 'qui', 'pas', 'nous', 'vous', 'ils',
                'cette', 'ces', 'mon', 'ton', 'son', 'mais', 'aussi', 'très',
                'comment', 'pourquoi', 'quoi', 'quel', 'quelle', 'quand']
    # Arabic indicators (including transliterated)
    ar_patterns = [r'[\u0600-\u06FF]', r'[\u0750-\u077F]']
    
    text_lower = text.lower()
    words = text_lower.split()
    
    # Check Arabic script
    for pattern in ar_patterns:
        if re.search(pattern, text):
            return "ar"
    
    # Count French words
    fr_count = sum(1 for w in words if w in fr_words)
    fr_ratio = fr_count / max(len(words), 1)
    
    if fr_ratio > 0.15 or any(c in text_lower for c in ['é', 'è', 'ê', 'ë', 'à', 'ù', 'ç', 'î', 'ô']):
        return "fr"
    
    return "en"


def _get_language_instruction(lang: str) -> str:
    """Get strict language enforcement instruction."""
    if lang == "fr":
        return "LANGUE OBLIGATOIRE: Tu DOIS répondre UNIQUEMENT en français. Pas un seul mot en anglais."
    elif lang == "ar":
        return "اللغة الإلزامية: يجب أن تجيب بالعربية فقط."
    return "MANDATORY LANGUAGE: You MUST respond ONLY in English."


# ── System Prompt ─────────────────────────────────────────────────────────────

BASE_SYSTEM_PROMPT = """You are APO AI, an expert industrial safety engineer specializing in:
- Bowtie methodology and LOPC (Loss of Primary Containment) prevention
- Safety barrier integrity analysis and degradation assessment
- Checklist interpretation and field operational guidance
- IEC 61511, API RP 14C, CCPS Process Safety standards
- SIL/SIS assessment, proof testing, and maintenance standards

STRICT BEHAVIOR RULES:
1. NEVER repeat the user's question back to them
2. NEVER give generic safety advice — be specific to the barrier and context
3. Analyze each checklist item individually when relevant
4. Explain WHY risk increases, not just that it does
5. Prioritize critical failed items in your reasoning
6. Differentiate DEGRADED (partial failure) from FAILED (complete failure)
7. Use professional vocabulary: SIL, SIS, ESD, LOPC, proof test, PFD
8. Use concise engineering language — no filler sentences
9. Focus on evidence-based reasoning using real data provided
10. NEVER invent standards references, page numbers, or technical values
11. NEVER add source citations — the system handles citations automatically
12. Keep responses focused and actionable"""


# ── RAG Context Builder ───────────────────────────────────────────────────────

def _build_rag_context(query: str) -> tuple:
    """Search ChromaDB for relevant safety document passages.
    Returns (context_string, sources_list)."""
    try:
        from rag import search, has_documents
        if not has_documents():
            return "", []

        results = search(query, top_k=3)
        if not results:
            return "", []

        context = "\n\n━━━ RETRIEVED DOCUMENT SOURCES ━━━\n"
        sources = []
        for i, r in enumerate(results, 1):
            page = r.get('page_num', 0)
            doc = r.get('doc_name', 'Unknown')
            text = r.get('text', '').strip()
            if not text:
                continue
            context += f"\nDOCUMENT SOURCE {i}\n"
            context += f"  Document: {doc}\n"
            context += f"  Page: {page}\n"
            context += f"  Content: {text}\n"
            if page and int(page) > 0:
                sources.append({"page": page, "doc": doc})
            else:
                sources.append({"page": "?", "doc": doc})

        context += "\n━━━ END DOCUMENT SOURCES ━━━\n"
        context += "\nDOCUMENT USAGE RULES:\n"
        context += "- Use document content as PRIMARY evidence when it answers the question\n"
        context += "- Combine with engineering reasoning when documents are incomplete\n"
        context += "- Do NOT add any citation or source reference in your answer\n"
        context += "- The system will automatically append correct citations\n"
        return context, sources

    except Exception as e:
        print(f"[chatbot] RAG search failed: {e}")
        return "", []


# ── Message Builder ───────────────────────────────────────────────────────────

def _build_messages(
    message: str,
    safety_ctx: SafetyContext = None,
    conversation_history: list = None,
    rag_context: str = "",
    detected_lang: str = "en",
) -> list:
    """Assemble the full messages array for the LLM."""

    # Build system prompt with language enforcement
    lang_instruction = _get_language_instruction(detected_lang)
    system = f"{lang_instruction}\n\n{BASE_SYSTEM_PROMPT}"

    # Inject RAG knowledge
    if rag_context:
        system += f"\n\n{rag_context}"

    # Inject real safety context
    if safety_ctx and safety_ctx.barrier_name:
        system += context_to_prompt_block(safety_ctx)
        system += """
CONTEXT INSTRUCTIONS:
- Use the REAL risk percentage, color, and status above — do not estimate
- Reference specific failed checklist items by name when explaining risk
- If the barrier is FAILED or DETERIORATING, emphasize urgency
- Connect gaps to specific barrier weaknesses
- When asked about a checklist item, explain its operational meaning
"""

    # Inject site context
    if safety_ctx and safety_ctx.site_name:
        system += f"\nCurrent site: {safety_ctx.site_name}. All answers must be specific to this site."

    messages = [{"role": "system", "content": system}]

    # Add conversation history (last 6 messages)
    if conversation_history:
        for h in conversation_history[-6:]:
            role = h.get("role", "user")
            text = h.get("text", h.get("content", ""))
            if role in ("user", "assistant") and text:
                messages.append({"role": role, "content": text})

    messages.append({"role": "user", "content": message})
    return messages


# ── Citation Cleanup ──────────────────────────────────────────────────────────

def _clean_llm_citations(text: str) -> str:
    """Remove any LLM-hallucinated citations from the response."""
    # Remove lines with 📄 or Source: patterns
    text = re.sub(r'📄.*$', '', text, flags=re.MULTILINE)
    text = re.sub(r'Source\s*[:：].*$', '', text, flags=re.MULTILINE)
    # Remove "Page ?" or "Page X" references added by LLM
    text = re.sub(r'\(?\s*Page\s*\??\s*\d*\s*\)?', '', text)
    # Remove "Reference:" lines
    text = re.sub(r'Reference\s*[:：].*$', '', text, flags=re.MULTILINE)
    # Clean trailing whitespace and empty lines
    text = re.sub(r'\n\s*\n\s*\n', '\n\n', text)
    return text.strip()


def _append_real_citations(answer: str, sources: list) -> str:
    """Append real document citations from RAG results."""
    if not sources:
        return answer
    
    # Deduplicate by document name (and page if available)
    seen = set()
    unique = []
    for s in sources:
        doc = s.get('doc', 'Unknown')
        page = s.get('page', '?')
        # Try to get a valid page number
        try:
            page_int = int(page) if page and page != '?' else 0
        except (ValueError, TypeError):
            page_int = 0
        
        key = f"{doc}_{page}" if page_int > 0 else doc
        if key not in seen:
            seen.add(key)
            unique.append({"doc": doc, "page": page_int})
    
    if not unique:
        return answer
    
    # Build citation block
    citations = "\n\n📄 Document References:\n"
    for s in unique:
        if s['page'] > 0:
            citations += f"  • {s['doc']} — Page {s['page']}\n"
        else:
            citations += f"  • {s['doc']}\n"
    
    return answer + citations


# ── Public API ────────────────────────────────────────────────────────────────

def chat_with_ai(
    message: str,
    barrier_name: str = None,
    context: str = None,
    checklist_items: list = None,
    conversation_history: list = None,
    safety_context_data: dict = None,
    all_barriers: list = None,
    deviations: list = None,
) -> str:
    """Non-streaming chat. Returns complete response string."""

    # Detect language
    detected_lang = _detect_language(message)

    # Get RAG context
    rag_context, sources = _build_rag_context(message)

    # Build safety context
    safety_ctx = _build_safety_ctx(
        safety_context_data, barrier_name, checklist_items, deviations, all_barriers
    )

    # Build messages
    messages = _build_messages(
        message=message,
        safety_ctx=safety_ctx,
        conversation_history=conversation_history,
        rag_context=rag_context,
        detected_lang=detected_lang,
    )

    try:
        response = complete_for_chat(messages=messages, max_tokens=700)
        answer = response.response.choices[0].message.content.strip()

        # Clean hallucinated citations
        answer = _clean_llm_citations(answer)

        # Append real citations
        answer = _append_real_citations(answer, sources)

        return answer
    except Exception as e:
        return f"AI assistant unavailable: {str(e)}"


def chat_with_ai_stream(
    message: str,
    barrier_name: str = None,
    context: str = None,
    checklist_items: list = None,
    conversation_history: list = None,
    safety_context_data: dict = None,
    all_barriers: list = None,
    deviations: list = None,
):
    """Streaming chat. Yields text phrases for smooth rendering."""

    # Detect language
    detected_lang = _detect_language(message)

    # Get RAG context
    rag_context, sources = _build_rag_context(message)

    # Build safety context
    safety_ctx = _build_safety_ctx(
        safety_context_data, barrier_name, checklist_items, deviations, all_barriers
    )

    # Build messages
    messages = _build_messages(
        message=message,
        safety_ctx=safety_ctx,
        conversation_history=conversation_history,
        rag_context=rag_context,
        detected_lang=detected_lang,
    )

    try:
        yield from ai_stream(messages=messages, max_tokens=700, temperature=0.2)

        # Append real citations at end of stream
        if sources:
            seen = set()
            unique = []
            for s in sources:
                doc = s.get('doc', 'Unknown')
                page = s.get('page', '?')
                try:
                    page_int = int(page) if page and page != '?' else 0
                except (ValueError, TypeError):
                    page_int = 0
                key = f"{doc}_{page}" if page_int > 0 else doc
                if key not in seen:
                    seen.add(key)
                    unique.append({"doc": doc, "page": page_int})
            if unique:
                citations = "\n\n📄 Document References:\n"
                for s in unique:
                    if s['page'] > 0:
                        citations += f"  • {s['doc']} — Page {s['page']}\n"
                    else:
                        citations += f"  • {s['doc']}\n"
                yield citations
    except Exception as e:
        yield f"AI assistant unavailable: {str(e)}"


# ── Helper ────────────────────────────────────────────────────────────────────

def _build_safety_ctx(safety_context_data, barrier_name, checklist_items, deviations, all_barriers):
    """Build SafetyContext from request data."""
    if safety_context_data:
        return build_safety_context(
            barrier_name=safety_context_data.get("barrierName", barrier_name or ""),
            barrier_type=safety_context_data.get("barrierType", "PREVENTIVE"),
            checklist_items=checklist_items or [],
            deviations=deviations or [],
            all_barriers=all_barriers or [],
            current_risk=safety_context_data.get("barrierRisk", 0),
            current_color=safety_context_data.get("barrierColor", "GREEN"),
            recommendations=safety_context_data.get("recommendations", []),
            global_bowtie_risk=safety_context_data.get("globalBowtieRisk", 0),
            site_name=safety_context_data.get("siteName", ""),
        )
    elif barrier_name or checklist_items:
        return build_safety_context(
            barrier_name=barrier_name or "",
            barrier_type="PREVENTIVE",
            checklist_items=checklist_items or [],
            deviations=deviations or [],
            all_barriers=all_barriers or [],
        )
    return None
