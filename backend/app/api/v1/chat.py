from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from fastapi.responses import StreamingResponse
from app.schemas.payload import ChatRequest
from app.services.rag_pipeline import RAGService
from app.services.tts_worker import generate_audio
from app.api.dependencies import get_rag_service
import json
from app.core.logger import app_logger

router = APIRouter()

@router.post("/")
async def chat_endpoint(
    request: ChatRequest, 
    background_tasks: BackgroundTasks,
    rag_service: RAGService = Depends(get_rag_service)
):
    """
    Handles student questions. Streams the response text directly to the UI while
    yielding status updates. Triggers TTS audio generation in the background upon completion.
    """
    try:
        if not rag_service:
            raise HTTPException(status_code=500, detail="RAGService not initialized")
            
        app_logger.info(f"--- New Chat Request for Notebook: {request.notebook_id} ---")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error before streaming: {str(e)}")
        
    async def stream_generator():
        try:
            async for chunk in rag_service.generate_explanation_stream(
                request.message, 
                request.notebook_id, 
                socratic_mode=request.socratic_mode, 
                history=request.history
            ):
                # Intercept the full_text event to trigger the background task
                if chunk.startswith('data: {"type": "full_text"'):
                    # Parse it out
                    data = json.loads(chunk[6:])
                    full_text = data.get("content", "")
                    user_id = request.user_id or "anonymous"
                    background_tasks.add_task(generate_audio, text=full_text, user_id=user_id)
                else:
                    yield chunk
        except Exception as e:
            app_logger.error(f"Error in chat stream: {e}")
            yield f'data: {json.dumps({"type": "error", "content": str(e)})}\n\n'
            yield "data: [DONE]\n\n"

    # We must attach the BackgroundTasks to the StreamingResponse
    return StreamingResponse(stream_generator(), media_type="text/event-stream", background=background_tasks)
