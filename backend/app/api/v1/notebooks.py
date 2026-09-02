from app.core.config import settings

from app.schemas.payload import NotebookCreate, NotesUpdate, OCRText, MessageItem, WhiteboardOCRRequest
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from supabase import create_client, Client
import os
from dotenv import load_dotenv

load_dotenv(override=True)

router = APIRouter()
supabase_url = settings.SUPABASE_URL
supabase_key = settings.SUPABASE_KEY

supabase: Client = None
if supabase_url and supabase_key:
    supabase = create_client(supabase_url, supabase_key)


import uuid

def get_db_user_id(clerk_id: str = None):
    """Resolve database user UUID using deterministic UUID5 from clerk_id"""
    if not supabase or not clerk_id:
        return None
    try:
        user_uuid = str(uuid.uuid5(uuid.NAMESPACE_OID, clerk_id))
        user_res = supabase.table("users").select("id").eq("id", user_uuid).execute()
        if user_res.data:
            return user_res.data[0]["id"]
            
        # Create user if doesn't exist
        new_user = supabase.table("users").insert({
            "id": user_uuid,
            "name": f"User {clerk_id[:6]}",
            "email": f"{clerk_id}@sage.ai"
        }).execute()
        return new_user.data[0]["id"] if new_user.data else None
    except Exception as e:
        print(f"Error resolving user: {e}")
        return None

@router.get("/")
async def get_notebooks(clerk_id: str = None):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    
    try:
        # Fetch notebooks and their sources
        query = supabase.table("notebooks").select("*, sources(*)").order("created_at", desc=True)
        if clerk_id:
            user_id = get_db_user_id(clerk_id)
            if user_id:
                query = query.eq("user_id", user_id)
                
        res = query.execute()
        notebooks = res.data or []
        
        for nb in notebooks:
            nb["pdf_url"] = None
            sources = nb.get("sources", [])
            if sources:
                first_src = sources[0]
                file_path = first_src.get("file_path") or ""
                if file_path.startswith("supabase:"):
                    storage_key = file_path.replace("supabase:", "")
                    try:
                        signed = supabase.storage.from_("bdf").create_signed_url(storage_key, 3600)
                        nb["pdf_url"] = signed.get("signedURL") or signed.get("signedUrl")
                    except Exception:
                        pass
        return {"notebooks": notebooks}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/")
async def create_notebook(notebook: NotebookCreate):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    
    try:
        user_id = get_db_user_id(notebook.clerk_id) if notebook.clerk_id else None
        
        if not user_id:
            # Fallback for older API requests
            user_res = supabase.table("users").select("id").limit(1).execute()
            if not user_res.data:
                # Create a dummy user
                new_user = supabase.table("users").insert({
                    "name": "Demo User",
                    "email": "demo@clerk.com"
                }).execute()
                user_id = new_user.data[0]["id"]
            else:
                user_id = user_res.data[0]["id"]
            
        # 2. Create the notebook
        res = supabase.table("notebooks").insert({
            "user_id": user_id,
            "title": notebook.title
        }).execute()
        
        return {"notebook": res.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/")
async def delete_all_notebooks(clerk_id: str = None):
    if not supabase or not clerk_id:
        raise HTTPException(status_code=500, detail="Supabase not configured or missing clerk_id")
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            raise HTTPException(status_code=404, detail="User not found")
        # Delete only notebooks belonging to this user
        res = supabase.table("notebooks").delete().eq("user_id", user_id).execute()
        count = len(res.data) if res.data else 0
        return {"message": f"Successfully deleted {count} notebook{'s' if count != 1 else ''}."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{notebook_id}")
async def delete_notebook(notebook_id: str, clerk_id: str = None):
    if not supabase or not clerk_id:
        raise HTTPException(status_code=500, detail="Supabase not configured or missing clerk_id")
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            raise HTTPException(status_code=404, detail="User not found")
        # Ensure the notebook belongs to the user
        supabase.table("notebooks").delete().eq("id", notebook_id).eq("user_id", user_id).execute()
        return {"message": "Notebook deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{notebook_id}")
async def update_notebook(notebook_id: str, notebook: NotebookCreate):
    if not supabase or not notebook.clerk_id:
        raise HTTPException(status_code=500, detail="Supabase not configured or missing clerk_id")
    try:
        user_id = get_db_user_id(notebook.clerk_id)
        if not user_id:
            raise HTTPException(status_code=404, detail="User not found")
        res = supabase.table("notebooks").update({"title": notebook.title}).eq("id", notebook_id).eq("user_id", user_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Notebook not found")
        return {"notebook": res.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{notebook_id}")
async def get_notebook(notebook_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        res = supabase.table("notebooks").select("*").eq("id", notebook_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Notebook not found")
        return {"notebook": res.data[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{notebook_id}/sources")
async def get_notebook_sources(notebook_id: str):
    """Get all source files for a notebook, including PDF download URLs."""
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        res = supabase.table("sources").select("*").eq("notebook_id", notebook_id).order("upload_date").execute()
        sources = []
        for source in (res.data or []):
            source_data = {
                "id": source["id"],
                "filename": source["filename"],
                "file_path": source.get("file_path"),
                "upload_date": source.get("upload_date"),
                "pdf_url": None
            }
            file_path = source.get("file_path") or ""
            
            if file_path.startswith("supabase:"):
                # Supabase Storage — generate a signed URL
                storage_key = file_path.replace("supabase:", "")
                try:
                    signed = supabase.storage.from_("bdf").create_signed_url(
                        storage_key, 3600
                    )
                    source_data["pdf_url"] = signed.get("signedURL") or signed.get("signedUrl")
                except Exception as url_err:
                    print(f"Warning: Could not create signed URL: {url_err}")
            elif file_path.startswith("local:"):
                # Local file — generate a URL to the local serve endpoint
                source_data["pdf_url"] = f"/api/notebooks/{notebook_id}/pdf/{source['id']}"
            # Skip sources with no file_path or file_path == "notes"
            
            sources.append(source_data)
        return {"sources": sources}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{notebook_id}/notes")
async def update_notebook_notes(notebook_id: str, payload: NotesUpdate):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        # 1. Update the notebook's notes column
        res = supabase.table("notebooks").update({"notes": payload.notes}).eq("id", notebook_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Notebook not found")
        
        # 2. Get or create the "Study Notes" source
        source_res = supabase.table("sources").select("id").eq("notebook_id", notebook_id).eq("filename", "Study Notes").execute()
        if source_res.data:
            source_id = source_res.data[0]["id"]
            # Delete old chunks for this source
            supabase.table("chunks").delete().eq("source_id", source_id).execute()
        else:
            new_source = supabase.table("sources").insert({
                "notebook_id": notebook_id,
                "filename": "Study Notes",
                "file_path": "notes"
            }).execute()
            source_id = new_source.data[0]["id"]
            
        # 3. Embed the new notes and insert as a chunk (if not empty)
        if payload.notes.strip():
            from app.services.embedder import get_embeddings
            # Basic chunking: if notes are huge, we should chunk them, but for now we embed as one chunk
            embeddings = await get_embeddings([payload.notes])
            if embeddings:
                supabase.table("chunks").insert({
                    "source_id": source_id,
                    "content": "[STUDY NOTES]\n" + payload.notes,
                    "page_number": 1,
                    "embedding": embeddings[0]
                }).execute()

        return {"message": "Notes updated and context synced successfully"}
    except Exception as e:
        print(f"Error updating notes: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{notebook_id}/ocr-chunk")
async def add_ocr_chunk(notebook_id: str, payload: OCRText):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        # 1. Fetch current notes
        res = supabase.table("notebooks").select("notes").eq("id", notebook_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Notebook not found")
            
        current_notes = res.data[0].get("notes") or ""
        new_text = f"\n\n[Whiteboard Addition]:\n{payload.text}"
        updated_notes = current_notes + new_text
        
        # 2. Call the update logic (reuses the same code by calling the handler directly)
        await update_notebook_notes(notebook_id, NotesUpdate(notes=updated_notes))
        
        return {"message": "OCR text appended to notes successfully"}
    except Exception as e:
        print(f"Error saving OCR chunk: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{notebook_id}/whiteboard-ocr")
async def process_whiteboard_ocr(notebook_id: str, payload: WhiteboardOCRRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        image_data = payload.image
        if not image_data:
             raise HTTPException(status_code=400, detail="No image provided")
             
        # Extract base64 part
        if "," in image_data:
            image_data = image_data.split(",")[1]
            
        import base64
        image_bytes = base64.b64decode(image_data)
        
        from app.services.gemini_manager import gemini_manager
        client = gemini_manager.get_client()
        if not client:
             raise HTTPException(status_code=500, detail="Gemini client not initialized")
             
        from google.genai import types
        
        try:
            response = client.models.generate_content(
                model='gemini-3.1-flash-lite',
                contents=[
                    "Extract the handwritten text, diagrams, or math from this whiteboard drawing. Output only the plain text interpretation. Do not include markdown formatting or commentary.",
                    types.Part.from_bytes(data=image_bytes, mime_type='image/png')
                ]
            )
            extracted_text = response.text if response.text else ""
            return {"text": extracted_text}
        except Exception as e:
            # Fallback if key rotation is needed
            if gemini_manager.rotate_key():
                client = gemini_manager.get_client()
                response = client.models.generate_content(
                    model='gemini-3.1-flash-lite',
                    contents=[
                        "Extract the handwritten text, diagrams, or math from this whiteboard drawing. Output only the plain text interpretation. Do not include markdown formatting or commentary.",
                        types.Part.from_bytes(data=image_bytes, mime_type='image/png')
                    ]
                )
                extracted_text = response.text if response.text else ""
                return {"text": extracted_text}
            raise e
            
    except Exception as e:
        print(f"Error processing whiteboard OCR: {e}")
        raise HTTPException(status_code=500, detail=str(e))

from typing import List, Optional, Any


@router.get("/{notebook_id}/messages")
async def get_notebook_messages(notebook_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        res = supabase.table("messages").select("*").eq("notebook_id", notebook_id).order("created_at", desc=False).execute()
        return {"messages": res.data or []}
    except Exception as e:
        print(f"Error fetching messages: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{notebook_id}/messages")
async def add_notebook_messages(notebook_id: str, payload: List[MessageItem]):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        # payload is a list of 2 messages (user, assistant)
        inserts = []
        for msg in payload:
            inserts.append({
                "notebook_id": notebook_id,
                "role": msg.role,
                "content": msg.content,
                "citations": msg.citations
            })
        if inserts:
            supabase.table("messages").insert(inserts).execute()
        return {"message": "Messages saved successfully"}
    except Exception as e:
        print(f"Error saving messages: {e}")
        raise HTTPException(status_code=500, detail=str(e))
