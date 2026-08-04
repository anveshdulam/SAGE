import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.embedder import get_embeddings

async def test():
    print("Testing embedder...")
    embs = await get_embeddings(["Hello world"])
    if embs:
        print(f"Success! Got {len(embs)} embeddings.")
    else:
        print("Failed to get embeddings.")

asyncio.run(test())
