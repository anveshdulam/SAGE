from fastapi import APIRouter, HTTPException
from app.services.retriever import retrieve_all_context
from app.services.syllabus_extractor import extract_syllabus_modules
from supabase import create_client, Client
import os

router = APIRouter()

supabase_url = os.environ.get("SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY")
supabase: Client = None
if supabase_url and supabase_key:
    supabase = create_client(supabase_url, supabase_key)

@router.get("/{notebook_id}/syllabus")
async def get_notebook_syllabus(notebook_id: str):
    """
    Decomposes the notebook's documents into an exhaustive, multi-module study syllabus.
    """
    chunks = await retrieve_all_context(notebook_id)
    if not chunks:
        return {
            "title": "Study Notebook",
            "total_pages": 0,
            "modules": []
        }

    # Fetch filename if available
    filename = "Study Document"
    if supabase:
        try:
            src_res = supabase.table("sources").select("filename").eq("notebook_id", notebook_id).limit(1).execute()
            if src_res.data and len(src_res.data) > 0:
                filename = src_res.data[0].get("filename", "Study Document")
        except Exception as e:
            print(f"Error getting source filename: {e}")

    syllabus = await extract_syllabus_modules(chunks, filename)
    return syllabus
