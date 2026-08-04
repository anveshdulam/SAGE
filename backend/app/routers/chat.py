import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import asyncio
from supabase import create_client, Client
import os
from dotenv import load_dotenv
from ..services.retriever import retrieve_context
from ..services.generator import generate_chat_response_stream

load_dotenv(override=True)

router = APIRouter()

supabase_url = os.environ.get("SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY")
supabase: Client = None
if supabase_url and supabase_key:
    supabase = create_client(supabase_url, supabase_key)

class ChatRequest(BaseModel):
    message: str
    socratic_mode: bool = False
    history: list[dict] = []

class MessageSave(BaseModel):
    role: str
    content: str
    citations: list = None


@router.get("/{notebook_id}/messages")
async def get_messages(notebook_id: str):
    """Retrieve all saved chat messages for a notebook."""
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        res = supabase.table("messages").select("*").eq("notebook_id", notebook_id).order("created_at").execute()
        return {"messages": res.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{notebook_id}/messages")
async def save_messages(notebook_id: str, messages: list[MessageSave]):
    """Save a batch of chat messages to the database."""
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        records = []
        for msg in messages:
            records.append({
                "notebook_id": notebook_id,
                "role": msg.role,
                "content": msg.content,
                "citations": msg.citations,
            })
        if records:
            supabase.table("messages").insert(records).execute()
        return {"message": f"Saved {len(records)} messages"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{notebook_id}/messages")
async def delete_messages(notebook_id: str):
    """Clear all chat messages for a notebook."""
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        supabase.table("messages").delete().eq("notebook_id", notebook_id).execute()
        return {"message": "Chat history cleared"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{notebook_id}/chat")
async def chat_with_notebook(notebook_id: str, request: ChatRequest):
    """
    Takes a user message, retrieves context, and streams the LLM response back using SSE.
    """
    
    # 1. Retrieve Context
    chunks = await retrieve_context(request.message, notebook_id)
    
    # 2. Generator Stream Function for SSE
    async def event_generator():
        try:
            # We must yield the citations first so the UI knows where the info came from
            if chunks:
                citations = []
                for c in chunks:
                    citations.append({
                        "filename": c.get("filename"),
                        "page_number": c.get("page_number"),
                        "similarity": c.get("similarity")
                    })
                yield f"data: {json.dumps({'type': 'citations', 'citations': citations})}\n\n"
            
            # Stream the LLM text
            async for chunk_text in generate_chat_response_stream(request.message, chunks, socratic_mode=request.socratic_mode, history=request.history):
                # Escape newlines for SSE
                text = chunk_text.replace('\n', '\\n')
                yield f"data: {json.dumps({'type': 'text', 'content': text})}\n\n"
                
            yield "data: [DONE]\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
