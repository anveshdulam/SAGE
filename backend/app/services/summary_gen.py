from google import genai
import os
from .retriever import retrieve_context, retrieve_all_context
from ..prompts.summary_prompt import build_summary_prompt

api_key = os.environ.get("gemini_api_key") or os.environ.get("GEMINI_API_KEY")
gemini_client = genai.Client(api_key=api_key) if api_key else None

async def generate_summary(notebook_id: str, complexity: str) -> str:
    if not gemini_client:
        return "Gemini API key is missing. Cannot generate summary."

    # Retrieve all chunks to get a comprehensive summary
    chunks = await retrieve_all_context(notebook_id)
    
    if not chunks:
        return "No notes found in this notebook to summarize. Please upload a document first."

    prompt = build_summary_prompt(complexity, chunks)
    
    try:
        response = await gemini_client.aio.models.generate_content(
            model="gemini-3.1-flash-lite",
            contents=prompt,
        )
        return response.text
    except Exception as e:
        return f"Error generating summary: {str(e)}"
