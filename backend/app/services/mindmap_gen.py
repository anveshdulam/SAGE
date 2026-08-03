import os
from google import genai
from google.genai import types
from ..prompts.mindmap_prompt import build_mindmap_prompt, build_node_details_prompt

from app.services.gemini_manager import gemini_manager

async def generate_mindmap(chunks: list[str]) -> str:
    """
    Takes a list of text chunks and generates a mindmap JSON.
    Returns a string containing the JSON structure.
    """
    context_text = "\n\n---\n\n".join(chunks)
    prompt = build_mindmap_prompt(context_text)
    
    max_retries = 2
    for attempt in range(max_retries):
        client = gemini_manager.get_client()
        try:
            response = await client.aio.models.generate_content(
                model="gemini-3.1-flash-lite",
                contents=prompt,
            )
            text = response.text
            # Clean up any potential markdown formatting the LLM might still stubbornly include
            if text.startswith("```json"):
                text = text[7:]
            if text.startswith("```"):
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]
            return text.strip()
        except Exception as e:
            error_msg = str(e)
            if ("429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg) and attempt < max_retries - 1:
                if gemini_manager.rotate_key():
                    continue
            print(f"Mindmap generation error: {e}")
            raise

async def generate_node_details(chunks: list[str], node_label: str) -> str:
    """
    Generates detailed information (definitions, formulas, examples) about a specific node.
    """
    context_text = "\n\n---\n\n".join(chunks)
    prompt = build_node_details_prompt(context_text, node_label)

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
            print(f"Node details generation error: {e}")
            raise
