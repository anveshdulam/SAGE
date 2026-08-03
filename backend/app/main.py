from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import auth, upload, notebooks, chat, summary, quiz, mindmap, audio, progress, arena, syllabus
from .middleware.security import SecurityMiddleware

app = FastAPI(title="SAGE API")

# Register Security Defense Middleware
app.add_middleware(SecurityMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(upload.router, prefix="/api/notebooks", tags=["upload"])
app.include_router(notebooks.router, prefix="/api/notebooks", tags=["notebooks"])
app.include_router(chat.router, prefix="/api/notebooks", tags=["chat"])
app.include_router(summary.router, prefix="/api/notebooks", tags=["summary"])
app.include_router(quiz.router, prefix="/api/notebooks", tags=["quiz"])
app.include_router(mindmap.router, prefix="/api/notebooks", tags=["mindmap"])
app.include_router(syllabus.router, prefix="/api/notebooks", tags=["syllabus"])
app.include_router(audio.router, prefix="/api/notebooks", tags=["audio"])
app.include_router(progress.router, prefix="/api/progress", tags=["progress"])
app.include_router(arena.router, prefix="/api/arena", tags=["arena"])


@app.get("/")
async def root():
    return {"message": "SAGE API is running"}

# Reloading uvicorn to load Deepgram API key and deepgram-sdk
