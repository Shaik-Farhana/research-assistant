import os
import asyncio
import logging
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
from dotenv import load_dotenv

from src.research_assistant import ResearchAssistant

# Load environment variables
load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Research Assistant API with Gemini", 
    version="1.0.0",
    description="AI-powered research assistant using Google Gemini for IEEE/ArXiv paper analysis"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variable for research assistant
research_assistant = None

class QueryRequest(BaseModel):
    question: str
    max_results: int = 5

class QueryResponse(BaseModel):
    answer: str
    sources: List[dict]
    usage_count: int
    model_used: str
    embedding_model: str

@app.on_event("startup")
async def startup_event():
    global research_assistant
    try:
        # Check for required environment variables
        if not (os.getenv('GEMINI_API_KEY') or os.getenv('GOOGLE_API_KEY')):
            logger.warning("GEMINI_API_KEY not found, running in demo mode")
        
        research_assistant = ResearchAssistant()
        await research_assistant.initialize()
        logger.info("Research Assistant with Gemini initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize Research Assistant: {e}")
        raise

@app.get("/health")
async def health_check():
    return {
        "status": "healthy", 
        "service": "Research Assistant API",
        "ai_provider": "Google Gemini",
        "version": "1.0.0"
    }

@app.post("/query", response_model=QueryResponse)
async def query_research(request: QueryRequest):
    if not research_assistant:
        raise HTTPException(status_code=503, detail="Service not initialized")
    
    try:
        result = await research_assistant.query(request.question, request.max_results)
        return QueryResponse(**result)
    except Exception as e:
        logger.error(f"Query processing failed: {e}")
        raise HTTPException(status_code=500, detail=f"Query processing failed: {str(e)}")

@app.post("/upload")
async def upload_paper(file: UploadFile = File(...)):
    if not file.filename.endswith(('.pdf', '.txt', '.docx')):
        raise HTTPException(status_code=400, detail="Only PDF, TXT, and DOCX files are supported")
    
    try:
        file_path = f"/app/data/uploads/{file.filename}"
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Trigger processing
        await research_assistant.process_uploaded_file(file_path)
        
        return {"message": f"File {file.filename} uploaded and processed successfully"}
    except Exception as e:
        logger.error(f"File upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")

@app.get("/stats")
async def get_stats():
    if not research_assistant:
        raise HTTPException(status_code=503, detail="Service not initialized")
    
    stats = await research_assistant.get_statistics()
    return stats

@app.get("/models")
async def get_available_models():
    """Get information about available Gemini models"""
    if not research_assistant:
        raise HTTPException(status_code=503, detail="Service not initialized")
    
    try:
        models_info = await research_assistant.get_gemini_models_info()
        return models_info
    except Exception as e:
        logger.error(f"Failed to get models info: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get models info: {str(e)}")

if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8080, reload=False)
