from pydantic import BaseModel
from typing import List, Optional, Any

class ChatRequest(BaseModel):
    message: str
    notebook_id: str
    user_id: Optional[str] = None
    socratic_mode: bool = False
    history: Optional[List[dict]] = None

class ChatResponse(BaseModel):
    text: str
    audio_status: str = "processing"

class MessageSave(BaseModel):
    notebook_id: str
    role: str
    content: str
    citations: Optional[Any] = None

class NotebookCreate(BaseModel):
    title: str
    clerk_id: Optional[str] = None

class NotesUpdate(BaseModel):
    notes: str

class OCRText(BaseModel):
    text: str

class WhiteboardOCRRequest(BaseModel):
    image: str

class MessageItem(BaseModel):
    role: str
    content: str
    citations: Optional[Any] = None

class SummaryRequest(BaseModel):
    notebook_id: str

class QuizGenerateRequest(BaseModel):
    notebook_id: str

class AnswerSubmit(BaseModel):
    question_id: int
    selected_option: str

class QuizSubmitRequest(BaseModel):
    notebook_id: str
    answers: List[AnswerSubmit]
    clerk_id: str

class ProgressStats(BaseModel):
    user_id: str
    xp: int
    level: int
    topics_mastered: int
    study_streak: int

class SRSAnswer(BaseModel):
    concept: str
    quality: int

class SM2Review(BaseModel):
    concept: str
    quality: int

class UserAuth(BaseModel):
    clerk_id: str
    email: str
    name: Optional[str] = None

class ArenaSubmit(BaseModel):
    topic: str
    answers: List[dict]

class MindMapResponse(BaseModel):
    nodes: list
    edges: list

