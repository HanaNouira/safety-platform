"""
RAG (Retrieval-Augmented Generation) Engine
- Extracts text from PDF
- Chunks it into ~500 word segments
- Generates embeddings with sentence-transformers (local, no API)
- Stores in ChromaDB (local vector database)
- Searches relevant passages for any query
"""

import os
import uuid
from pathlib import Path
from typing import List, Optional

from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
import chromadb
from chromadb.config import Settings

# ── Config ───────────────────────────────────────────────────────────────────

CHROMA_DIR   = Path(__file__).parent / "chroma_db"
UPLOADS_DIR  = Path(__file__).parent / "uploads"
CHUNK_SIZE   = 400   # words per chunk
CHUNK_OVERLAP = 50   # words overlap between chunks
TOP_K        = 4     # number of passages to retrieve per query
EMBED_MODEL  = "all-MiniLM-L6-v2"  # ~90MB, fast, good quality

CHROMA_DIR.mkdir(exist_ok=True)
UPLOADS_DIR.mkdir(exist_ok=True)

# ── Lazy-loaded singletons ────────────────────────────────────────────────────

_embed_model: Optional[SentenceTransformer] = None
_chroma_client = None
_collection = None


def _get_embed_model() -> SentenceTransformer:
    global _embed_model
    if _embed_model is None:
        print("[RAG] Loading embedding model (first time ~30s)...")
        _embed_model = SentenceTransformer(EMBED_MODEL)
        print("[RAG] Embedding model ready.")
    return _embed_model


def _get_collection():
    global _chroma_client, _collection
    if _collection is None:
        _chroma_client = chromadb.PersistentClient(path=str(CHROMA_DIR))
        _collection = _chroma_client.get_or_create_collection(
            name="safety_documents",
            metadata={"hnsw:space": "cosine"}
        )
    return _collection


# ── Text extraction ───────────────────────────────────────────────────────────

def extract_text_from_pdf(file_path: str) -> list:
    """Extract text per page, returns list of (page_num, text) tuples."""
    reader = PdfReader(file_path)
    pages = []
    for i, page in enumerate(reader.pages, 1):
        text = page.extract_text()
        if text and text.strip():
            pages.append((i, text.strip()))
    return pages


# ── Chunking ──────────────────────────────────────────────────────────────────

def chunk_text_with_pages(pages: list, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list:
    """
    Chunk text while tracking which page each chunk comes from.
    Returns list of (chunk_text, primary_page, all_pages) tuples.
    """
    chunks = []
    word_pages = []
    for page_num, text in pages:
        for word in text.split():
            word_pages.append((word, page_num))

    start = 0
    while start < len(word_pages):
        end = min(start + chunk_size, len(word_pages))
        chunk_words = [wp[0] for wp in word_pages[start:end]]
        chunk_page_nums = sorted(set(wp[1] for wp in word_pages[start:end]))
        chunk_text = " ".join(chunk_words)
        if len(chunk_text.strip()) > 50:
            primary_page = chunk_page_nums[0]
            chunks.append((chunk_text, primary_page, chunk_page_nums))
        start += chunk_size - overlap
    return chunks


# ── Indexing ──────────────────────────────────────────────────────────────────

def index_document(file_path: str, doc_name: str) -> dict:
    """
    Extract text from PDF, chunk it with page tracking, embed it, store in ChromaDB.
    """
    print(f"[RAG] Indexing: {doc_name}")

    # Extract text per page
    pages = extract_text_from_pdf(file_path)
    if not pages:
        raise ValueError("Could not extract text from PDF. Make sure it's not a scanned image.")

    # Chunk with page tracking
    chunks_with_pages = chunk_text_with_pages(pages)
    print(f"[RAG] {len(chunks_with_pages)} chunks created from {len(pages)} pages")

    # Embed
    model = _get_embed_model()
    chunk_texts = [c[0] for c in chunks_with_pages]
    embeddings = model.encode(chunk_texts, show_progress_bar=False).tolist()

    # Store in ChromaDB with page metadata
    collection = _get_collection()
    doc_id = str(uuid.uuid4())[:8]

    ids = [f"{doc_id}_chunk_{i}" for i in range(len(chunks_with_pages))]
    metadatas = [
        {
            "doc_name": doc_name,
            "doc_id": doc_id,
            "chunk_index": i,
            "page_num": c[1],
            "all_pages": ",".join(str(p) for p in c[2])
        }
        for i, c in enumerate(chunks_with_pages)
    ]

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=chunk_texts,
        metadatas=metadatas
    )

    print(f"[RAG] Indexed {len(chunks_with_pages)} chunks for '{doc_name}' (id: {doc_id})")
    return {"doc_id": doc_id, "doc_name": doc_name, "chunks": len(chunks_with_pages)}


# ── Search ────────────────────────────────────────────────────────────────────

def search(query: str, top_k: int = TOP_K) -> List[dict]:
    """
    Search for the most relevant passages for a given query.
    Returns list of dicts: {text, page_num, doc_name, all_pages}
    """
    collection = _get_collection()

    if collection.count() == 0:
        return []

    model = _get_embed_model()
    query_embedding = model.encode([query]).tolist()

    results = collection.query(
        query_embeddings=query_embedding,
        n_results=min(top_k, collection.count()),
        include=["documents", "distances", "metadatas"]
    )

    passages = results["documents"][0] if results["documents"] else []
    distances = results["distances"][0] if results["distances"] else []
    metadatas = results["metadatas"][0] if results["metadatas"] else []

    output = []
    for passage, dist, meta in zip(passages, distances, metadatas):
        if dist < 0.7:  # relevance threshold
            output.append({
                "text": passage,
                "page_num": meta.get("page_num", "?"),
                "all_pages": meta.get("all_pages", "?"),
                "doc_name": meta.get("doc_name", "document")
            })

    # Always return at least 2 results even if below threshold
    if not output and passages:
        for passage, meta in zip(passages[:2], metadatas[:2]):
            output.append({
                "text": passage,
                "page_num": meta.get("page_num", "?"),
                "all_pages": meta.get("all_pages", "?"),
                "doc_name": meta.get("doc_name", "document")
            })

    return output


# ── Document management ───────────────────────────────────────────────────────

def list_documents() -> List[dict]:
    """List all indexed documents."""
    collection = _get_collection()
    if collection.count() == 0:
        return []

    results = collection.get(include=["metadatas"])
    seen = {}
    for meta in results["metadatas"]:
        doc_id = meta.get("doc_id", "unknown")
        if doc_id not in seen:
            seen[doc_id] = {
                "doc_id": doc_id,
                "doc_name": meta.get("doc_name", "Unknown"),
                "chunks": 0
            }
        seen[doc_id]["chunks"] += 1

    return list(seen.values())


def delete_document(doc_id: str) -> bool:
    """Delete all chunks of a document from ChromaDB."""
    collection = _get_collection()
    results = collection.get(where={"doc_id": doc_id}, include=["metadatas"])
    ids_to_delete = results["ids"]
    if ids_to_delete:
        collection.delete(ids=ids_to_delete)
        print(f"[RAG] Deleted {len(ids_to_delete)} chunks for doc_id={doc_id}")
        return True
    return False


def has_documents() -> bool:
    """Check if any documents are indexed."""
    try:
        return _get_collection().count() > 0
    except Exception:
        return False
