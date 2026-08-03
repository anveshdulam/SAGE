from google import genai
import os
from dotenv import load_dotenv
from ..prompts.chat_prompt import build_chat_prompt

load_dotenv()

api_key = os.environ.get("gemini_api_key") or os.environ.get("GEMINI_API_KEY")
gemini_client = genai.Client(api_key=api_key) if api_key else None

# Re-export build_chat_prompt as build_prompt for backward compatibility
build_prompt = build_chat_prompt

async def generate_chat_response_stream(query: str, retrieved_chunks: list[dict], socratic_mode: bool = False):
    """
    Calls Gemini API with the context and streams the response.
    Yields text chunks.
    """
    if not gemini_client:
        yield "Gemini API key is missing. Cannot generate response."
        return

    prompt = build_chat_prompt(query, retrieved_chunks, socratic_mode)
    
    try:
        response_stream = await gemini_client.aio.models.generate_content_stream(
            model="gemini-3.1-flash-lite",
            contents=prompt,
        )
        async for chunk in response_stream:
            yield chunk.text
    except Exception as e:
        yield f"Error generating response: {str(e)}"
