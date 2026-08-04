import asyncio
import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from supabase import create_client
from app.services.embedder import get_embeddings
from dotenv import load_dotenv

load_dotenv(override=True)

async def fix_embeddings():
    supabase_url = os.environ.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY")
    supabase = create_client(supabase_url, supabase_key)
    
    # Get all chunks where embedding is null
    res = supabase.table("chunks").select("*").is_("embedding", "null").execute()
    chunks = res.data
    
    if not chunks:
        print("No chunks missing embeddings!")
        return
        
    print(f"Found {len(chunks)} chunks missing embeddings. Generating...")
    
    # Process in small batches
    batch_size = 20
    for i in range(0, len(chunks), batch_size):
        batch = chunks[i:i+batch_size]
        texts = [c["content"] for c in batch]
        
        embeddings = await get_embeddings(texts)
        if not embeddings:
            print(f"Failed to generate embeddings for batch {i}")
            continue
            
        print(f"Generated {len(embeddings)} embeddings. Updating database...")
        for j, chunk in enumerate(batch):
            supabase.table("chunks").update({"embedding": embeddings[j]}).eq("id", chunk["id"]).execute()
            
    print("Finished fixing embeddings!")

if __name__ == "__main__":
    asyncio.run(fix_embeddings())
