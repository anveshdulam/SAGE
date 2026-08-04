from google import genai
import os
from .retriever import retrieve_context, retrieve_all_context
from ..prompts.summary_prompt import build_summary_prompt

from app.services.gemini_manager import gemini_manager

async def generate_summary(notebook_id: str, complexity: str, user_requirements: str = None) -> str:
    client = gemini_manager.get_client()
    if not client:
        return "Gemini API key is missing. Cannot generate summary."

    # Retrieve all chunks to get a comprehensive summary
    chunks = await retrieve_all_context(notebook_id)
    
    if not chunks:
        return "No notes found in this notebook to summarize. Please upload a document first."

    prompt = build_summary_prompt(complexity, chunks, user_requirements)
    
    max_retries = 2
    for attempt in range(max_retries):
        client = gemini_manager.get_client()
        try:
            response = await client.aio.models.generate_content(
                model="gemini-3.1-flash-lite",
                contents=prompt,
            )
            return response.text
        except Exception as e:
            error_msg = str(e)
            if ("429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg) and attempt < max_retries - 1:
                if gemini_manager.rotate_key():
                    continue
            return f"Error generating summary: {str(e)}"
