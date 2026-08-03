import json
from fastapi import APIRouter, HTTPException
import uuid

from app.services.retriever import retrieve_all_context
from app.services.mindmap_gen import generate_mindmap, generate_node_details
from pydantic import BaseModel

router = APIRouter()

class MindMapResponse(BaseModel):
    nodes: list
    edges: list

@router.post("/{notebook_id}/mindmap", response_model=MindMapResponse)
async def create_mindmap(notebook_id: str):
    """
    Generate a mindmap from all the chunks in the notebook.
    """
    # 1. Get all chunks for this notebook
    chunks = await retrieve_all_context(notebook_id)
    
    if not chunks:
        raise HTTPException(status_code=400, detail="No text chunks found to generate mindmap")
        
    chunk_texts = [chunk.get('content', '') for chunk in chunks]
    
    # 2. Generate JSON
    try:
        mindmap_json_str = await generate_mindmap(chunk_texts)
        mindmap_data = json.loads(mindmap_json_str)
        return mindmap_data
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Failed to parse mindmap generation from LLM")
    except Exception as e:
        print(f"Error generating mindmap: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate mindmap")

@router.get("/{notebook_id}/mindmap/node-details")
async def get_node_details_query(notebook_id: str, label: str):
    """
    Get detailed information about a specific node using query parameter.
    """
    return await _fetch_node_details(notebook_id, label)

@router.get("/{notebook_id}/mindmap/node/{node_label:path}")
async def get_node_details(notebook_id: str, node_label: str):
    """
    Get detailed information about a specific node in the mindmap (supports slashes).
    """
    return await _fetch_node_details(notebook_id, node_label)

async def _fetch_node_details(notebook_id: str, node_label: str):
    chunks = await retrieve_all_context(notebook_id)
    if not chunks:
        raise HTTPException(status_code=400, detail="No context found for this notebook.")
        
    chunk_texts = [chunk.get('content', '') for chunk in chunks]
    
    try:
        details = await generate_node_details(chunk_texts, node_label)
        return {"details": details}
    except Exception as e:
        print(f"Error getting node details for '{node_label}': {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve node details")
