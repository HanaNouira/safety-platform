"""
APO AI Service
FastAPI server that provides:
- Risk analysis for barriers (checklist → risk % + color + recommendations)
- Global risk calculation for the Bowtie
- AI Chatbot with RAG (document-aware responses)
- Document upload and management for RAG
"""

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
import shutil
import json
from pathlib import Path

from risk_engine import analyze_barrier_risk, calculate_global_risk
from chatbot import chat_with_ai, chat_with_ai_stream
from ai_client import get_client_status

app = FastAPI(
    title="APO AI Service",
    description="AI Risk Analysis Engine for Bowtie Safety Management",
    version="2.0.0"
)

# Allow requests from Spring Boot and React
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:9095",
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request/Response Models ──────────────────────────────────────────────────

class ChecklistItem(BaseModel):
    itemId: Optional[int] = None
    descriptionC: Optional[str] = None
    description: Optional[str] = None
    checked: bool = False

class Deviation(BaseModel):
    deviationId: Optional[int] = None
    workOrderNotExecuted: Optional[str] = None
    unit: Optional[str] = None
    risk: Optional[str] = None
    loPCBarrier: Optional[str] = None

class BarrierAnalysisRequest(BaseModel):
    barrierId: int
    barrierName: str
    barrierType: str
    checklistItems: List[ChecklistItem]
    deviations: List[Deviation] = []
    allBarriers: Optional[List[dict]] = []

class BarrierRiskResult(BaseModel):
    barrierId: int
    barrierName: str
    barrierType: str
    riskPercentage: float
    colorCode: str

class GlobalRiskRequest(BaseModel):
    barriers: List[BarrierRiskResult]

class ChatRequest(BaseModel):
    message: str
    barrierName: Optional[str] = None
    context: Optional[str] = None
    checklistItems: Optional[List[dict]] = None
    conversationHistory: Optional[List[dict]] = None
    safetyContext: Optional[dict] = None
    allBarriers: Optional[List[dict]] = None
    deviations: Optional[List[dict]] = None


# ── Endpoints ────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "APO AI Service is running", "version": "2.0.0", "mode": "local (Ollama)"}

@app.get("/health")
def health():
    return {"status": "healthy"}

@app.get("/test")
def test():
    return {"status": "AI service working", "mode": "local"}


@app.post("/api/ai/analyze-barrier")
def analyze_barrier(request: BarrierAnalysisRequest):
    """Analyze a single barrier's risk based on its checklist."""
    try:
        checklist = [item.dict() for item in request.checklistItems]
        deviations = [dev.dict() for dev in request.deviations]

        result = analyze_barrier_risk(
            barrier_name=request.barrierName,
            barrier_type=request.barrierType,
            checklist_items=checklist,
            deviations=deviations,
            all_barriers=request.allBarriers or []
        )

        return {
            "barrierId": request.barrierId,
            "barrierName": request.barrierName,
            "riskPercentage": result["risk_percentage"],
            "colorCode": result["color_code"],
            "barrierStatus": result.get("barrier_status", "DEGRADED"),
            "confidenceScore": result.get("confidence_score", 75),
            "trend": result.get("trend", "STABLE"),
            "explanation": result["explanation"],
            "recommendations": result["recommendations"]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/ai/global-risk")
def global_risk(request: GlobalRiskRequest):
    """Calculate the global LOPC risk from all barrier assessments."""
    try:
        barriers = [
            {
                "barrier_name": b.barrierName,
                "barrier_type": b.barrierType,
                "risk_percentage": b.riskPercentage,
                "color_code": b.colorCode
            }
            for b in request.barriers
        ]
        return calculate_global_risk(barriers)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/ai/chat")
def chat(request: ChatRequest):
    """AI Chatbot — RAG-aware, connected to real safety context."""
    try:
        response = chat_with_ai(
            message=request.message,
            barrier_name=request.barrierName,
            context=request.context,
            checklist_items=request.checklistItems,
            conversation_history=request.conversationHistory,
            safety_context_data=request.safetyContext,
            all_barriers=request.allBarriers,
            deviations=request.deviations,
        )
        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/ai/chat/stream")
def chat_stream(request: ChatRequest):
    """Streaming chatbot — phrase-level streaming for smooth rendering."""
    def event_generator():
        try:
            for phrase in chat_with_ai_stream(
                message=request.message,
                barrier_name=request.barrierName,
                context=request.context,
                checklist_items=request.checklistItems,
                conversation_history=request.conversationHistory,
                safety_context_data=request.safetyContext,
                all_barriers=request.allBarriers,
                deviations=request.deviations,
            ):
                yield f"data: {json.dumps({'token': phrase})}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# ── AI Status ─────────────────────────────────────────────────────────────────

@app.get("/api/ai/status")
def ai_status():
    """Returns current AI client configuration."""
    return get_client_status()

@app.get("/api/ai/usage")
def ai_usage():
    """Usage stats — unlimited for local mode."""
    return {
        "mode": "local",
        "used_today": 0,
        "daily_limit": "unlimited",
        "remaining": "unlimited",
        "percentage": 0,
    }


# ── Document Management (RAG) ─────────────────────────────────────────────────

UPLOADS_DIR = Path(__file__).parent / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)


@app.post("/api/ai/upload-document")
async def upload_document(file: UploadFile = File(...)):
    """Upload a PDF document and index it for RAG."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    try:
        from rag import index_document

        file_path = UPLOADS_DIR / file.filename
        with open(file_path, "wb") as f:
            shutil.copyfileobj(file.file, f)

        result = index_document(str(file_path), file.filename)
        return {
            "message": f"Document '{file.filename}' indexed successfully.",
            "doc_id": result["doc_id"],
            "doc_name": result["doc_name"],
            "chunks": result["chunks"]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/ai/documents")
def list_documents():
    """List all indexed documents."""
    try:
        from rag import list_documents as _list
        return {"documents": _list()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/ai/documents/{doc_id}")
def delete_document(doc_id: str):
    """Delete a document from the vector store."""
    try:
        from rag import delete_document as _delete
        success = _delete(doc_id)
        if success:
            return {"message": f"Document {doc_id} deleted."}
        raise HTTPException(status_code=404, detail="Document not found.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Run ──────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
