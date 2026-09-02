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
    
    # Register isolated routers with versioning fallback (/api/v1 and legacy /api)
    for prefix in ["/api/v1", "/api"]:
        app.include_router(auth.router, prefix=f"{prefix}/auth", tags=["Auth"])
        app.include_router(upload.router, prefix=f"{prefix}/notebooks", tags=["Ingestion"])
        app.include_router(notebooks.router, prefix=f"{prefix}/notebooks", tags=["Notebooks"])
        app.include_router(chat.router, prefix=f"{prefix}/chat", tags=["Generation"])
        app.include_router(summary.router, prefix=f"{prefix}/notebooks", tags=["Summary"])
        app.include_router(quiz.router, prefix=f"{prefix}/notebooks", tags=["Quiz"])
        app.include_router(mindmap.router, prefix=f"{prefix}/notebooks", tags=["MindMap"])
        app.include_router(syllabus.router, prefix=f"{prefix}/notebooks", tags=["Syllabus"])
        app.include_router(audio.router, prefix=f"{prefix}/audio", tags=["Audio"])
        app.include_router(progress.router, prefix=f"{prefix}/progress", tags=["Progress"])
        app.include_router(arena.router, prefix=f"{prefix}/arena", tags=["Arena"])
    
    @app.get("/")
    async def root():
        return {"message": "SAGE Engine API is running"}
        
    return app

app = create_app()
