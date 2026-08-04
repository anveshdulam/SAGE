from supabase import create_client, Client
import os
from dotenv import load_dotenv
from .embedder import get_embeddings

load_dotenv(override=True)

supabase_url = os.environ.get("SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY")

supabase: Client = None
if supabase_url and supabase_key:
    try:
        supabase = create_client(supabase_url, supabase_key)
    except Exception as e:
        print(f"Warning: Failed to initialize Supabase retriever client: {e}")

async def retrieve_context(query: str, notebook_id: str, match_threshold: float = 0.0, match_count: int = 5):
    """
    Takes a user query, generates an embedding for it, and searches Supabase
    pgvector for the most similar chunks in the specified notebook.
    """
    if not supabase:
        return []
        
    # 1. Embed the query
    embeddings = await get_embeddings([query])
    if not embeddings:
        return []
        
    query_embedding = embeddings[0]
    
    # 2. Search Postgres using our RPC function
    try:
        response = supabase.rpc(
            "match_chunks",
            {
                "query_embedding": query_embedding,
                "match_threshold": match_threshold,
                "match_count": match_count,
                "p_notebook_id": notebook_id
            }
        ).execute()
        
        return response.data
    except Exception as e:
        print(f"Error retrieving context: {e}")
        return []

async def retrieve_all_context(notebook_id: str):
    """
    Retrieves all chunks for a given notebook, ordered by page number.
    This is useful for full-document operations like summarization or comprehensive quizzes,
    bypassing vector search which might miss context or fail on small datasets with ivfflat.
    """
    if not supabase:
        return []
        
    try:
        # First get the sources for this notebook
        sources_res = supabase.table("sources").select("id, filename").eq("notebook_id", notebook_id).execute()
        if not sources_res.data:
            return []
            
        source_ids = [s["id"] for s in sources_res.data]
        source_map = {s["id"]: s["filename"] for s in sources_res.data}
        
        # Then get all chunks for these sources
        chunks_res = supabase.table("chunks").select("id, source_id, content, page_number").in_("source_id", source_ids).order("page_number").execute()
        
        results = []
        for c in chunks_res.data:
            c["filename"] = source_map.get(c["source_id"])
            results.append(c)
            
        return results
    except Exception as e:
        print(f"Error retrieving all context: {e}")
        return []
