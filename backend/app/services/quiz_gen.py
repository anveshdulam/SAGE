import json
import re
from google import genai
from pydantic import BaseModel
import os
from .retriever import retrieve_context, retrieve_all_context
from ..prompts.quiz_prompt import build_quiz_prompt

api_key = os.environ.get("gemini_api_key") or os.environ.get("GEMINI_API_KEY")
gemini_client = genai.Client(api_key=api_key) if api_key else None

async def generate_quiz_questions(notebook_id: str, num_questions: int = 5, difficulty: str = "Medium") -> list[dict]:
    if not gemini_client:
        raise Exception("Gemini API key is missing.")

    chunks = await retrieve_all_context(notebook_id)
    
    if not chunks:
        raise Exception("No notes found in this notebook.")

    prompt = build_quiz_prompt(num_questions, difficulty, chunks)
    
    response = await gemini_client.aio.models.generate_content(
        model="gemini-3.1-flash-lite",
        contents=prompt,
    )
    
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
