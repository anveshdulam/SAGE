from app.core.logger import app_logger
from app.core.config import settings
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from supabase import create_client, Client
import os
import uuid
from pathlib import Path
from dotenv import load_dotenv
from app.services.parser import extract_text_from_pdf
from app.services.chunker import process_pages
from app.services.embedder import get_embeddings




load_dotenv(override=True)

router = APIRouter()
supabase_url = settings.SUPABASE_URL
supabase_key = settings.SUPABASE_KEY

supabase: Client = None
if supabase_url and supabase_key:
    supabase = create_client(supabase_url, supabase_key)

# Local PDF storage directory (fallback when Supabase Storage is unavailable)
LOCAL_PDF_DIR = Path(__file__).parent.parent.parent / "uploaded_pdfs"
LOCAL_PDF_DIR.mkdir(exist_ok=True)

@router.post("/{notebook_id}/upload")
async def upload_pdf(notebook_id: str, file: UploadFile = File(...)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    
    filename_lower = file.filename.lower()
    allowed_extensions = ('.pdf', '.md', '.markdown', '.txt')
    if not filename_lower.endswith(allowed_extensions):
        raise HTTPException(status_code=400, detail="Only PDF, Markdown (.md), and Text (.txt) files are supported")
        
    try:
        file_bytes = await file.read()
        
        # 1. Determine Content-Type
        content_type = "application/pdf"
        if filename_lower.endswith(('.md', '.markdown')):
            content_type = "text/markdown"
        elif filename_lower.endswith('.txt'):
            content_type = "text/plain"

        # 2. Try Supabase Storage first, fall back to local file storage
        storage_path = None
        try:
            unique_name = f"{notebook_id}/{uuid.uuid4().hex}_{file.filename}"
            supabase.storage.from_("bdf").upload(
                unique_name,
                file_bytes,
                {"content-type": content_type}
            )
            storage_path = f"supabase:{unique_name}"
        except Exception as storage_err:
            print(f"Supabase Storage unavailable, using local fallback: {storage_err}")
            # Fallback: save to local filesystem
            local_dir = LOCAL_PDF_DIR / notebook_id
            local_dir.mkdir(exist_ok=True)
            local_filename = f"{uuid.uuid4().hex}_{file.filename}"
            local_path = local_dir / local_filename
            local_path.write_bytes(file_bytes)
            storage_path = f"local:{notebook_id}/{local_filename}"
        
        # 3. Parse Document
        app_logger.info(f"Extracting text from {file.filename}...")
        pages = extract_text_from_pdf(file_bytes, file.filename)
        app_logger.info(f"Extracted {len(pages)} pages.")
        
        # 3. Chunk text
        app_logger.info("Chunking text...")
        chunks = process_pages(pages)
        app_logger.info(f"Created {len(chunks)} chunks.")
        
        # 4. Save source (with storage path)
        source_res = supabase.table("sources").insert({
            "notebook_id": notebook_id,
            "filename": file.filename,
            "file_path": storage_path,
        }).execute()
        source_id = source_res.data[0]["id"]
        app_logger.info(f"Saved source record with ID: {source_id}")
        
        # 5. Get embeddings and save chunks
        if chunks:
            texts = [c["content"] for c in chunks]
            app_logger.info("Generating embeddings for chunks...")
            embeddings = await get_embeddings(texts)
            app_logger.info(f"Generated {len(embeddings)} embeddings.")
            
            if embeddings:
                chunk_records = []
                for idx, c in enumerate(chunks):
                    chunk_records.append({
                        "source_id": source_id,
                        "content": c["content"],
                        "page_number": c["page_number"],
                        "embedding": embeddings[idx]
                    })
                
                app_logger.info(f"Saving {len(chunk_records)} chunks to database...")
                supabase.table("chunks").insert(chunk_records).execute()
            else:
                chunk_records = []
                for idx, c in enumerate(chunks):
                    chunk_records.append({
                        "source_id": source_id,
                        "content": c["content"],
                        "page_number": c["page_number"],
                    })
                app_logger.info(f"Saving {len(chunk_records)} chunks to database without embeddings...")
                supabase.table("chunks").insert(chunk_records).execute()
                
        app_logger.info(f"Successfully processed and uploaded {file.filename}.")
        return {
            "message": "Upload successful", 
            "source_id": source_id, 
            "chunks_processed": len(chunks),
            "storage_path": storage_path
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{notebook_id}/pdf/{source_id}")
async def serve_local_pdf(notebook_id: str, source_id: str):
    """Serve a locally-stored PDF file for the viewer."""
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    
    try:
        # Get the source record to find the file path
        res = supabase.table("sources").select("file_path, filename").eq("id", source_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Source not found")
        
        file_path = res.data[0].get("file_path")
        filename = res.data[0].get("filename", "document.pdf")
        
        if not file_path:
            raise HTTPException(status_code=404, detail="No PDF file stored for this source")
        
        if file_path.startswith("local:"):
            # Serve from local filesystem
            relative_path = file_path.replace("local:", "")
            local_file = LOCAL_PDF_DIR / relative_path
            if not local_file.exists():
                raise HTTPException(status_code=404, detail="PDF file not found on disk")
            return FileResponse(
                str(local_file), 
                media_type="application/pdf",
                filename=filename
            )
        else:
            raise HTTPException(status_code=400, detail="PDF is stored in Supabase Storage, use the signed URL instead")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
