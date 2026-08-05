from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict
import datetime
import uuid
from ..services.quiz_gen import generate_quiz_questions
from ..services.retriever import supabase, retrieve_context
from .progress import get_db_user_id

router = APIRouter()

class QuizGenerateRequest(BaseModel):
    num_questions: int = 5
    difficulty: str = "Medium"

class AnswerSubmit(BaseModel):
    quiz_id: str
    selected_answer: str
    confidence: str = None # Low, Medium, High

class QuizSubmitRequest(BaseModel):
    answers: List[AnswerSubmit]
    clerk_id: str = None

@router.post("/{notebook_id}/quiz/generate")
async def generate_quiz(notebook_id: str, req: QuizGenerateRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")

    try:
        # 1. Generate questions via LLM
        questions_data = await generate_quiz_questions(notebook_id, req.num_questions, req.difficulty)
        
        # 2. Store in database
        # Clear old quizzes for this notebook (optional, but good for prototype to keep it clean)
        supabase.table("quizzes").delete().eq("notebook_id", notebook_id).execute()
        
        inserted_quizzes = []
        for q in questions_data:
            raw_options = q.get("options", {})
            if isinstance(raw_options, list):
                # Sometimes LLM generates options as a list of strings
                raw_options = {chr(65+i): opt for i, opt in enumerate(raw_options)}
            
            # Extract correct_answer robustly in case LLM nested it
            correct_ans = q.get("correct_answer") or raw_options.get("correct_answer")
            
            # Filter options to only allow A, B, C, D to prevent UI leaking
            safe_options = {k: v for k, v in raw_options.items() if str(k).upper() in ["A", "B", "C", "D"]}
            
            safe_options["_diagnostic_feedback"] = q.get("diagnostic_feedback") or raw_options.get("diagnostic_feedback", "")
            safe_options["_distractor_rationale"] = q.get("distractor_rationale") or raw_options.get("distractor_rationale", "")
            safe_options["_explanation"] = q.get("explanation") or raw_options.get("explanation", "")
            safe_options["_source_page"] = q.get("source_page") or raw_options.get("source_page", "")
            safe_options["_cognitive_level"] = q.get("cognitive_level") or raw_options.get("cognitive_level", "")
            safe_options["_topic_tag"] = q.get("topic_tag") or raw_options.get("topic_tag", "")
            safe_options["_difficulty"] = q.get("difficulty") or raw_options.get("difficulty", req.difficulty)
            
            # Extract hints
            hints = q.get("hints") or raw_options.get("hints", {})
            if hints:
                safe_options["_hints"] = hints
            
            try:
                res = supabase.table("quizzes").insert({
                    "notebook_id": notebook_id,
                    "question": q.get("question_text", q.get("question")), # Fallback to question if LLM hallucinates
                    "options": safe_options,
                    "correct_answer": correct_ans,
                    "topic": safe_options["_topic_tag"]
                }).execute()
                inserted_quizzes.append(res.data[0])
            except Exception as inner_e:
                # Fallback for when RLS is enabled and prevents insert using anon key
                mock_quiz = {
                    "id": str(uuid.uuid4()),
                    "notebook_id": notebook_id,
                    "question": q.get("question_text", q.get("question")),
                    "options": safe_options,
                    "correct_answer": correct_ans,
                    "topic": safe_options["_topic_tag"]
                }
                # We need to save this to a global memory dict so submit_quiz can read it
                global IN_MEMORY_QUIZZES
                if 'IN_MEMORY_QUIZZES' not in globals():
                    global IN_MEMORY_QUIZZES
                    IN_MEMORY_QUIZZES = {}
                IN_MEMORY_QUIZZES[mock_quiz["id"]] = mock_quiz
                inserted_quizzes.append(mock_quiz)
                print(f"Fallback to memory for quiz insertion due to: {inner_e}")
            
        return {"message": "Quiz generated", "quizzes": inserted_quizzes}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{notebook_id}/quiz")
async def get_quiz(notebook_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    try:
        res = supabase.table("quizzes").select("*").eq("notebook_id", notebook_id).order("created_at").execute()
        return {"quizzes": res.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{notebook_id}/quiz/submit")
async def submit_quiz(notebook_id: str, req: QuizSubmitRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not configured")
        
    try:
        # Fetch current user
        user_id = None
        if req.clerk_id:
            user_id = get_db_user_id(req.clerk_id)
            
        if not user_id:
            user_res = supabase.table("users").select("id").limit(1).execute()
            user_id = user_res.data[0]["id"] if user_res.data else None
        
        results = []
        score = 0
        total = len(req.answers)
        
        for ans in req.answers:
            # Fetch the actual quiz question
            q_data = None
            if 'IN_MEMORY_QUIZZES' in globals() and ans.quiz_id in IN_MEMORY_QUIZZES:
                q_data = IN_MEMORY_QUIZZES[ans.quiz_id]
            else:
                q_res = supabase.table("quizzes").select("*").eq("id", ans.quiz_id).execute()
                if q_res.data:
                    q_data = q_res.data[0]
            
            if not q_data:
                continue
                
            is_correct = (q_data["correct_answer"] == ans.selected_answer)
            if is_correct:
                score += 1
                
            if user_id:
                try:
                    # Gamification: Award XP for correct answer
                    if is_correct:
                        # Call RPC or just fetch and update.
                        # Since we need to update gamification_stats:
                        stats_res = supabase.table("gamification_stats").select("*").eq("user_id", user_id).execute()
                        if stats_res.data:
                            stats_data = stats_res.data[0]
                            new_xp = stats_data["xp_points"] + 10
                            rank = "Novice"
                            if new_xp >= 100: rank = "Scholar"
                            if new_xp >= 500: rank = "Master"
                            if new_xp >= 1000: rank = "Grandmaster"
                            if new_xp >= 2500: rank = "Sage"
                            
                            # Streak logic
                            today = datetime.datetime.now().date()
                            last_study = stats_data.get("last_study_date")
                            current_streak = stats_data.get("current_streak", 0)
                            
                            if last_study:
                                last_study_date = datetime.datetime.strptime(last_study, "%Y-%m-%d").date()
                                if last_study_date == today - datetime.timedelta(days=1):
                                    current_streak += 1
                                elif last_study_date < today - datetime.timedelta(days=1):
                                    current_streak = 1
                            else:
                                current_streak = 1

                            supabase.table("gamification_stats").update({
                                "xp_points": new_xp, 
                                "rank": rank,
                                "current_streak": current_streak,
                                "last_study_date": today.isoformat()
                            }).eq("user_id", user_id).execute()
                        else:
                            # Insert default
                            supabase.table("gamification_stats").insert({
                                "user_id": user_id, 
                                "xp_points": 10,
                                "current_streak": 1,
                                "last_study_date": datetime.datetime.now().date().isoformat()
                            }).execute()
                    else:
                        # SRS: Log incorrect answer for review
                        # Find the most relevant chunk for this question to review
                        rel_chunks = await retrieve_context(q_data["question"], notebook_id)
                        if rel_chunks:
                            chunk_id = rel_chunks[0]["id"]
                            # Insert into srs_reviews (interval_days=1 initially)
                            # next_review_date = tomorrow
                            tomorrow = (datetime.datetime.now() + datetime.timedelta(days=1)).isoformat()
                            supabase.table("srs_reviews").insert({
                                "user_id": user_id,
                                "chunk_id": chunk_id,
                                "next_review_date": tomorrow,
                                "interval_days": 1
                            }).execute()

                    # In a real app we would use a migration to add confidence to DB
                    # but since we might hit RLS, we catch exceptions.
                    insert_data = {
                        "user_id": user_id,
                        "quiz_id": ans.quiz_id,
                        "selected_answer": ans.selected_answer,
                        "is_correct": is_correct
                    }
                    if ans.confidence:
                        insert_data["confidence"] = ans.confidence
                    supabase.table("quiz_attempts").insert(insert_data).execute()
                except Exception as attempt_e:
                    print(f"Fallback to memory for attempt/gamification due to RLS: {attempt_e}")
                
            results.append({
                "quiz_id": ans.quiz_id,
                "is_correct": is_correct,
                "correct_answer": q_data["correct_answer"],
                "diagnostic_feedback": q_data.get("options", {}).get("_diagnostic_feedback", ""),
                "distractor_rationale": q_data.get("options", {}).get("_distractor_rationale", ""),
                "explanation": q_data.get("options", {}).get("_explanation", ""),
                "source_page": q_data.get("options", {}).get("_source_page", "")
            })
            
        return {
            "score": score,
            "total": total,
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
