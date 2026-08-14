import json
import logging
from app.core.config import settings
from supabase import create_client, Client
import os
from dotenv import load_dotenv
from .embedder import get_embeddings

load_dotenv(override=True)

from app.services.gemini_manager import gemini_manager

logger = logging.getLogger(__name__)

supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

async def retrieve_context(query: str, notebook_id: str, match_threshold: float = 0.0, match_count: int = 8) -> list:
    """
    Retrieves the most relevant chunks from Supabase Vector DB for a given query and notebook.
    Now includes a robust fallback mechanism to handle 0 results from ivfflat index.
    """
    # 1. Get embedding for the query using Gemini
    query_embeddings = await get_embeddings([query])
    query_embedding = query_embeddings[0] if query_embeddings else None
    
    if not query_embedding:
        logger.error("[RAG] Error: Failed to generate query embedding.")
        return []
        
    # 2. Try the primary vector search RPC
    try:
        response = supabase.rpc(
            "match_chunks",
            {
                "query_embedding": query_embedding,
                "filter_notebook_id": notebook_id,
                "match_threshold": match_threshold,
                "match_count": match_count
            }
        ).execute()
        
        if response.data:
            return response.data
            
    except Exception as e:
        logger.error(f"[RAG] Error retrieving context via RPC: {e}")

    # 3. FALLBACK: Exact cosine similarity in Python
    # This ensures RAG works even if the ivfflat index returns 0 results for small datasets.
    logger.warning(f"[RAG] RPC returned 0 results. Falling back to exact search for {notebook_id}...")
    try:
        # Get all source IDs for this notebook
        sources_res = supabase.table("sources").select("id, filename").eq("notebook_id", notebook_id).execute()
        if not sources_res.data:
            return []
            
        source_ids = [s["id"] for s in sources_res.data]
        source_map = {s["id"]: s.get("filename", "Unknown Document") for s in sources_res.data}
        if not source_ids:
            return []
            
        # Get all chunks for these sources
        chunks_res = supabase.table("chunks").select("id, content, page_number, source_id, embedding").in_("source_id", source_ids).execute()
        if not chunks_res.data:
            return []
            
        import math
        def cosine_similarity(vec1, vec2):
            if not vec1 or not vec2 or len(vec1) != len(vec2):
                return -1.0
            dot_product = sum(a * b for a, b in zip(vec1, vec2))
            mag1 = math.sqrt(sum(a * a for a in vec1))
            mag2 = math.sqrt(sum(b * b for b in vec2))
            if mag1 == 0 or mag2 == 0:
                return -1.0
            return dot_product / (mag1 * mag2)
            
        # Calculate similarity for all chunks
        scored_chunks = []
        for c in chunks_res.data:
            emb = c.get('embedding')
            if not emb:
                continue
            if isinstance(emb, str):
                emb = json.loads(emb)
                
            sim = cosine_similarity(query_embedding, emb)
            if sim >= match_threshold:
                c['similarity'] = sim
                c['filename'] = source_map.get(c['source_id'], 'Unknown Document')
                # Delete heavy embedding payload before sorting/returning
                if 'embedding' in c:
                    del c['embedding']
                scored_chunks.append(c)
                
        # Sort by highest similarity
        scored_chunks.sort(key=lambda x: x['similarity'], reverse=True)
        return scored_chunks[:match_count]
        
    except Exception as e:
        logger.error(f"[RAG] Fallback exact search failed: {e}")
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
