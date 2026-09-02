import json
import asyncio
import logging
from app.services.gemini_manager import gemini_manager
from app.services.retriever import retrieve_context
from app.prompts.chat_prompt import build_chat_prompt

logger = logging.getLogger(__name__)

class RAGService:
    def __init__(self):
        # Local pretrained models removed per user request.
        # We rely strictly on Gemini API keys for intelligence and embeddings.
        pass

    async def generate_explanation_stream(self, query: str, notebook_id: str = None, socratic_mode: bool = False, history: list = None):
        """
        An async generator that yields status updates followed by the streamed text chunks.
        """
        logger.info(f"[RAG] Processing query: {query}")
        # Yield initial status
        yield f"data: {json.dumps({'type': 'status', 'content': 'Searching specific PDF context...'})}\n\n"
        
        # 1. Fetch top relevant matches from VectorDB
        top_chunks = []
        if notebook_id:
            logger.info(f"[RAG] Retrieving vector matches for notebook {notebook_id}...")
            # We must use a low threshold (0.0) because meta-queries like "what is this about?" 
            # have very low semantic similarity to the actual document content.
            chunks = await retrieve_context(query, notebook_id, match_threshold=0.0, match_count=8)
            top_chunks = chunks
            
            logger.info(f"[RAG] Found {len(chunks)} highly relevant chunks above threshold.")
            
            # Send citations if chunks were found
            if chunks:
                citations = []
                for idx, chunk in enumerate(chunks):
                    if chunk.get("filename"):
                        citations.append({"id": idx, "filename": chunk["filename"], "page": chunk.get("page_number")})
                if citations:
                    yield f"data: {json.dumps({'type': 'citations', 'citations': citations})}\n\n"
        
        # Yield status before generating
        yield f"data: {json.dumps({'type': 'status', 'content': 'Generating intelligent answer...'})}\n\n"

        prompt = build_chat_prompt(query, top_chunks, socratic_mode=socratic_mode, history=history)
        
        client = gemini_manager.get_client()
        if not client:
            logger.error("[RAG] Error: Gemini API key is missing.")
            yield f"data: {json.dumps({'type': 'error', 'content': 'Gemini API key is missing. Cannot generate response.'})}\n\n"
            yield "data: [DONE]\n\n"
            return
            
        full_text = ""
        try:
            # 3. Stream the LLM response
            response = await client.aio.models.generate_content_stream(
                model="gemini-3.1-flash-lite",
                contents=prompt
            )
            
            logger.info("[RAG] Streaming tokens to client...")
            async for chunk in response:
                if chunk.text:
                    full_text += chunk.text
                    yield f"data: {json.dumps({'type': 'text', 'content': chunk.text})}\n\n"
            
            logger.info("[RAG] Stream complete.")
        except Exception as e:
            logger.error(f"[RAG] Error during generation: {e}")
            yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\n\n"
            
        # Send a special internal message so the router can intercept the final text for TTS
        yield f"data: {json.dumps({'type': 'full_text', 'content': full_text})}\n\n"
        yield "data: [DONE]\n\n"
