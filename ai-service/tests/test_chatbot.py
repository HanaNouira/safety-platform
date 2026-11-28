"""
Tests for Chatbot — language detection, citation cleanup, RAG integration.
Run: pytest tests/test_chatbot.py -v
"""
import pytest
import sys
sys.path.insert(0, '..')

from chatbot import _detect_language, _clean_llm_citations, _append_real_citations


# ══════════════════════════════════════════════════════════════════════════════
# LANGUAGE DETECTION
# ══════════════════════════════════════════════════════════════════════════════

class TestLanguageDetection:
    def test_english(self):
        assert _detect_language("What is a safety barrier?") == "en"

    def test_french(self):
        assert _detect_language("Qu'est-ce qu'une barrière de sécurité?") == "fr"

    def test_french_with_accents(self):
        assert _detect_language("Les équipements sont vérifiés") == "fr"

    def test_arabic_script(self):
        assert _detect_language("ما هو حاجز السلامة؟") == "ar"

    def test_mixed_dominant_french(self):
        assert _detect_language("Je veux savoir le risque de cette barrière") == "fr"

    def test_empty_string(self):
        result = _detect_language("")
        assert result == "en"  # default

    def test_single_word_english(self):
        assert _detect_language("barrier") == "en"

    def test_short_french(self):
        assert _detect_language("c'est quoi une barrière?") == "fr"


# ══════════════════════════════════════════════════════════════════════════════
# CITATION CLEANUP
# ══════════════════════════════════════════════════════════════════════════════

class TestCitationCleanup:
    def test_removes_emoji_citation(self):
        text = "This is a barrier.\n📄 Source: Barriers.pdf, Page 42"
        result = _clean_llm_citations(text)
        assert "📄" not in result
        assert "Page 42" not in result

    def test_removes_source_line(self):
        text = "Answer here.\nSource: CCPS Guidelines, Page 18"
        result = _clean_llm_citations(text)
        assert "Source:" not in result

    def test_removes_page_question_mark(self):
        text = "Some text (Page ?) more text"
        result = _clean_llm_citations(text)
        assert "Page ?" not in result

    def test_preserves_normal_text(self):
        text = "The barrier is effective with 85% completion rate."
        result = _clean_llm_citations(text)
        assert result == text

    def test_removes_multiple_citations(self):
        text = "Answer.\n📄 Source: doc1.pdf, Page 5\n📄 Source: doc2.pdf, Page 10"
        result = _clean_llm_citations(text)
        assert "📄" not in result

    def test_removes_reference_line(self):
        text = "Text here.\nReference: IEC 61511, Section 11.9"
        result = _clean_llm_citations(text)
        assert "Reference:" not in result


# ══════════════════════════════════════════════════════════════════════════════
# REAL CITATION APPENDING
# ══════════════════════════════════════════════════════════════════════════════

class TestAppendRealCitations:
    def test_appends_valid_sources(self):
        sources = [{"doc": "Barriers.pdf", "page": 42}]
        result = _append_real_citations("Answer text", sources)
        assert "📄 Document References:" in result
        assert "Barriers.pdf — Page 42" in result

    def test_skips_page_zero(self):
        sources = [{"doc": "test.pdf", "page": 0}]
        result = _append_real_citations("Answer", sources)
        assert "📄" not in result

    def test_empty_sources(self):
        result = _append_real_citations("Answer", [])
        assert result == "Answer"

    def test_deduplicates_sources(self):
        sources = [
            {"doc": "Barriers.pdf", "page": 42},
            {"doc": "Barriers.pdf", "page": 42},
        ]
        result = _append_real_citations("Answer", sources)
        assert result.count("Page 42") == 1

    def test_multiple_different_sources(self):
        sources = [
            {"doc": "doc1.pdf", "page": 10},
            {"doc": "doc2.pdf", "page": 25},
        ]
        result = _append_real_citations("Answer", sources)
        assert "doc1.pdf — Page 10" in result
        assert "doc2.pdf — Page 25" in result
