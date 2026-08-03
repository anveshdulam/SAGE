import json
import re
from google import genai
from pydantic import BaseModel
import os
from .retriever import retrieve_context, retrieve_all_context
from ..prompts.quiz_prompt import build_quiz_prompt

from app.services.gemini_manager import gemini_manager

async def generate_quiz_questions(notebook_id: str, num_questions: int = 5, difficulty: str = "Medium") -> list[dict]:
    client = gemini_manager.get_client()
    if not client:
        raise Exception("Gemini API key is missing.")

    chunks = await retrieve_all_context(notebook_id)
    
    if not chunks:
        raise Exception("No notes found in this notebook.")

    prompt = build_quiz_prompt(num_questions, difficulty, chunks)
    
    max_retries = 2
    for attempt in range(max_retries):
        client = gemini_manager.get_client()
        try:
            response = await client.aio.models.generate_content(
                model="gemini-3.1-flash-lite",
                contents=prompt,
            )
            break
        except Exception as e:
            error_msg = str(e)
            if ("429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg) and attempt < max_retries - 1:
                if gemini_manager.rotate_key():
                    continue
            raise Exception(f"Error generating quiz: {str(e)}")
    
    response_text = response.text.strip()
    # Strip markdown block if it was included despite instructions
    if response_text.startswith("```json"):
        response_text = response_text[7:]
    if response_text.endswith("```"):
        response_text = response_text[:-3]
    
    response_text = response_text.strip()
    
    # Remove trailing commas that break json.loads
    response_text = re.sub(r',\s*([\]}])', r'\1', response_text)
    
    try:
        data = json.loads(response_text)
        return data
    except json.JSONDecodeError as e:
        print("Failed to decode JSON from LLM. Raw:", response_text)
        raise Exception("Failed to parse quiz questions from AI.")
