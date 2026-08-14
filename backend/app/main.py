from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.api.v1 import auth, upload, notebooks, chat, summary, quiz, mindmap, audio, progress, arena, syllabus
from app.middleware.security import SecurityMiddleware
import logging

# Global services accessible via dependency injection
services = {}

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize clients
    from app.services.rag_pipeline import RAGService
    
    print("Initializing RAG Service (Gemini API mode only)...")
    services["rag_service"] = RAGService()
    print("SAGE Engine API is ready.")
    
    yield
    
    # Shutdown: Clean up resources
    print("Shutting down SAGE API...")
    services.clear()

def create_app() -> FastAPI:
    app = FastAPI(
        title="SAGE Engine API", 
        version="2.0.0", 
        lifespan=lifespan
    )
    
    # Security Middleware
    app.add_middleware(SecurityMiddleware)
    
    # CORS configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://localhost:3000", "*"], 
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Serve static audio files
    app.mount("/static", StaticFiles(directory="static"), name="static")
    
    # Register isolated routers
    app.include_router(auth.router, prefix="/api/v1/auth", tags=["Auth"])
    app.include_router(upload.router, prefix="/api/v1/notebooks", tags=["Ingestion"])
    app.include_router(notebooks.router, prefix="/api/v1/notebooks", tags=["Notebooks"])
    app.include_router(chat.router, prefix="/api/v1/chat", tags=["Generation"])
    app.include_router(summary.router, prefix="/api/v1/notebooks", tags=["Summary"])
    app.include_router(quiz.router, prefix="/api/v1/notebooks", tags=["Quiz"])
    app.include_router(mindmap.router, prefix="/api/v1/notebooks", tags=["MindMap"])
    app.include_router(syllabus.router, prefix="/api/v1/notebooks", tags=["Syllabus"])
    app.include_router(audio.router, prefix="/api/v1/audio", tags=["Audio"])
    app.include_router(progress.router, prefix="/api/v1/progress", tags=["Progress"])
    app.include_router(arena.router, prefix="/api/v1/arena", tags=["Arena"])
    
    @app.get("/")
    async def root():
        return {"message": "SAGE Engine API is running"}
        
    return app

app = create_app()
