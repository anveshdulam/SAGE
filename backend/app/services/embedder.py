from google import genai
import os
from dotenv import load_dotenv

load_dotenv(override=True)

from app.services.gemini_manager import gemini_manager

async def get_embeddings(texts: list[str]) -> list[list[float]]:
    if not texts or not gemini_manager.get_client():
        return []
    
    import asyncio
    
    embeddings = []
    # Gemini allows 1500 RPM on free tier for embeddings, but bursting 2000+ chunks will hit 429.
    # We add a small delay and a robust retry loop for 429 errors.
    for i, text in enumerate(texts):
        max_retries = 5
        base_delay = 2
        for attempt in range(max_retries):
            client = gemini_manager.get_client()
            try:
                response = client.models.embed_content(
                    model="gemini-embedding-2",
                    contents=text,
                    config=genai.types.EmbedContentConfig(
                        output_dimensionality=768
                    )
                )
                embeddings.append(response.embeddings[0].values)
                break
            except Exception as e:
                error_msg = str(e)
                if "429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg or "quota" in error_msg.lower():
                    if attempt < max_retries - 1:
                        # Attempt to rotate the key immediately
                        did_rotate = gemini_manager.rotate_key()
                        
                        if did_rotate:
                            # If we successfully rotated, retry instantly with the new key without sleeping
                            continue
                            
                        # If rotation isn't possible, fall back to exponential backoff
                        sleep_time = base_delay * (2 ** attempt)
                        print(f"Rate limited (chunk {i+1}/{len(texts)}). Retrying in {sleep_time}s...")
                        await asyncio.sleep(sleep_time)
                    else:
                        print(f"Failed to embed chunk after {max_retries} attempts: {e}")
                        # Return empty to fail gracefully
                        return []
                else:
                    print(f"Embedding error: {e}")
                    return []
        
        # Throttle base rate to ~20 requests per second (1200 RPM) to stay under 1500 RPM limit
        await asyncio.sleep(0.05)
        
    return embeddings
