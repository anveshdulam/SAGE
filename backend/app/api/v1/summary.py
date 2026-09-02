
from app.schemas.payload import SummaryRequest
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.summary_gen import generate_summary

router = APIRouter()


@router.post("/{notebook_id}/summary")
async def get_summary(notebook_id: str, req: SummaryRequest):
    try:
        summary_text = await generate_summary(notebook_id, req.complexity_level, req.user_requirements)
        return {"summary": summary_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
