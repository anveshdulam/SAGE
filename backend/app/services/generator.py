from google import genai
import os
from dotenv import load_dotenv
from ..prompts.chat_prompt import build_chat_prompt
load_dotenv(override=True)

from app.services.gemini_manager import gemini_manager

# Re-export build_chat_prompt as build_prompt for backward compatibility
build_prompt = build_chat_prompt

async def generate_chat_response_stream(query: str, retrieved_chunks: list[dict], socratic_mode: bool = False, history: list[dict] = None):
    """
    Calls Gemini API with the context and streams the response.
    Yields text chunks.
    """
    client = gemini_manager.get_client()
    if not client:
        yield "Gemini API key is missing. Cannot generate response."
        return

    prompt = build_chat_prompt(query, retrieved_chunks, socratic_mode, history)
    
    max_retries = 2
    for attempt in range(max_retries):
        client = gemini_manager.get_client()
        try:
            response_stream = await client.aio.models.generate_content_stream(
                model="gemini-3.1-flash-lite",
                contents=prompt,
            )
            async for chunk in response_stream:
                yield chunk.text
            break # Stream completed successfully
        except Exception as e:
            error_msg = str(e)
            if ("429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg) and attempt < max_retries - 1:
                did_rotate = gemini_manager.rotate_key()
                if did_rotate:
                    continue # Retry instantly with new key
            yield f"Error generating response: {str(e)}"
            break
