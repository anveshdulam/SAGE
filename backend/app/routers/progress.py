from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
import os
import datetime
from collections import defaultdict
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv(override=True)

router = APIRouter()
supabase_url = os.environ.get("SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY")

supabase: Client = None
if supabase_url and supabase_key:
    supabase = create_client(supabase_url, supabase_key)

class ProgressStats(BaseModel):
    xp_points: int
    current_streak: int
    rank: str
    matches_played: int
    matches_won: int
    badges: list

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

@router.get("/stats/{clerk_id}")
async def get_stats(clerk_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
        
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            raise HTTPException(status_code=404, detail="No users in database")

        res = supabase.table("gamification_stats").select("*").eq("user_id", user_id).execute()
        if not res.data:
            default_stats = {
                "user_id": user_id,
                "xp_points": 0,
                "current_streak": 0,
                "rank": "Novice",
                "matches_played": 0,
                "matches_won": 0,
                "badges": []
            }
            supabase.table("gamification_stats").insert(default_stats).execute()
            return default_stats
            
        return res.data[0]
    except Exception as e:
        print(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/srs-due/{clerk_id}")
async def get_srs_due(clerk_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
        
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            return []

        res = supabase.table("srs_reviews").select("*").eq("user_id", user_id).lte("next_review_date", "now()").execute()
        reviews = res.data or []
        
        if not reviews:
            return []
            
        chunk_ids = [r["chunk_id"] for r in reviews if r.get("chunk_id")]
        if chunk_ids:
            chunks_res = supabase.table("chunks").select("id, content, source_id").in_("id", chunk_ids).execute()
            chunks_map = {c["id"]: c for c in (chunks_res.data or [])}
            for r in reviews:
                if r.get("chunk_id") in chunks_map:
                    r["chunks"] = chunks_map[r["chunk_id"]]
                    
        return reviews
    except Exception as e:
        print(f"Error fetching SRS due: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/workout-items/{clerk_id}")
async def get_workout_items(clerk_id: str):
    """
    Returns real user flashcards and weak spots generated from uploaded notebook sources.
    No hardcoded fake data.
    """
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
    
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            return {"flashcards": [], "weakSpots": [], "hasNotebooks": False}

        # 1. Fetch user's real notebooks
        nb_res = supabase.table("notebooks").select("id, title, created_at").eq("user_id", user_id).execute()
        notebooks = nb_res.data or []
        
        if not notebooks:
            return {"flashcards": [], "weakSpots": [], "hasNotebooks": False, "totalNotebooks": 0}

        notebook_ids = [nb["id"] for nb in notebooks]

        # 2. Fetch real chunks from the user's sources
        chunks_res = supabase.table("chunks").select("id, content, source_id, sources!inner(notebook_id, filename)").in_("sources.notebook_id", notebook_ids).limit(30).execute()
        chunks = chunks_res.data or []

        flashcards = []
        for i, chunk in enumerate(chunks[:12]):
            content = chunk.get("content", "").strip()
            if not content:
                continue
            
            # Formulate flashcard from actual chunk text
            lines = [l.strip() for l in content.split("\n") if len(l.strip()) > 15]
            title = chunk.get("sources", {}).get("filename", "Uploaded Syllabus")
            
            front = lines[0] if lines else f"Key concept from {title}"
            back = "\n".join(lines[1:4]) if len(lines) > 1 else content[:200] + "..."

            flashcards.append({
                "id": chunk.get("id", f"fc_{i}"),
                "topic": title.replace(".pdf", "").replace("_", " "),
                "front": front,
                "back": back,
                "masteryLevel": 1,
                "interval": "1 day"
            })

        # 3. Fetch real weak spots from quiz attempts
        attempts_res = supabase.table("quiz_attempts").select("is_correct, quizzes(topic)").eq("user_id", user_id).execute()
        attempts = attempts_res.data or []
        
        topic_tally = defaultdict(lambda: {"correct": 0, "total": 0})
        for a in attempts:
            t = a.get("quizzes", {}).get("topic") or "General"
            topic_tally[t]["total"] += 1
            if a.get("is_correct"):
                topic_tally[t]["correct"] += 1

        weak_spots = []
        for topic_name, tally in topic_tally.items():
            if tally["total"] > 0:
                acc = round((tally["correct"] / tally["total"]) * 100)
                if acc < 70:  # Concept needs practice
                    weak_spots.append({
                        "id": f"ws_{topic_name}",
                        "subject": topic_name,
                        "concept": f"Active Recall Drill - {topic_name}",
                        "accuracy": f"{acc}%",
                        "drillCount": tally["total"]
                    })

        return {
            "flashcards": flashcards,
            "weakSpots": weak_spots,
            "hasNotebooks": len(notebooks) > 0,
            "totalNotebooks": len(notebooks)
        }

    except Exception as e:
        print(f"Error fetching workout items: {e}")
        return {"flashcards": [], "weakSpots": [], "hasNotebooks": False, "error": str(e)}

@router.post("/srs-quiz/{clerk_id}")
async def generate_srs_quiz(clerk_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
        
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            raise HTTPException(status_code=404, detail="No users in DB")

        res = supabase.table("srs_reviews").select("*").eq("user_id", user_id).lte("next_review_date", "now()").execute()
        due_reviews = res.data or []
        
        if not due_reviews:
            return {"questions": []}
            
        chunk_ids = [r["chunk_id"] for r in due_reviews if r.get("chunk_id")]
        chunks_map = {}
        if chunk_ids:
            chunks_res = supabase.table("chunks").select("id, content, source_id").in_("id", chunk_ids).execute()
            chunks_map = {c["id"]: c for c in (chunks_res.data or [])}
            
        for r in due_reviews:
            if r.get("chunk_id") in chunks_map:
                r["chunks"] = chunks_map[r["chunk_id"]]
            
        due_chunks = due_reviews[:5]
        questions = []
        for review in due_chunks:
            chunk_content = review.get("chunks", {}).get("content", "")
            if chunk_content:
                from ..services.quiz_gen import llm, parser
                prompt = f"Generate 1 multiple choice question based on this text:\n\n{chunk_content}"
                response = await llm.ainvoke(prompt)
                try:
                    parsed = parser.parse(response.content)
                    q = parsed.questions[0]
                    options = {chr(65+i): opt for i, opt in enumerate(q.options)}
                    questions.append({
                        "id": review["id"],
                        "question": q.question_text,
                        "options": options,
                        "correct_answer": q.correct_answer,
                        "explanation": q.explanation
                    })
                except Exception as parse_e:
                    print(f"Error parsing SRS question: {parse_e}")
                    
        return {"questions": questions}
    except Exception as e:
        print(f"Error generating SRS quiz: {e}")
        raise HTTPException(status_code=500, detail=str(e))

class SRSAnswer(BaseModel):
    review_id: str
    is_correct: bool

@router.post("/srs-submit/{clerk_id}")
async def submit_srs_quiz(clerk_id: str, answers: list[SRSAnswer]):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
        
    try:
        for ans in answers:
            res = supabase.table("srs_reviews").select("interval_days").eq("id", ans.review_id).execute()
            if not res.data: continue
            
            interval = res.data[0]["interval_days"]
            if ans.is_correct:
                interval = interval * 2
            else:
                interval = 1
                
            next_date = (datetime.datetime.now() + datetime.timedelta(days=interval)).isoformat()
            supabase.table("srs_reviews").update({"interval_days": interval, "next_review_date": next_date}).eq("id", ans.review_id).execute()
            
        return {"message": "SRS updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/pomodoro-reward/{clerk_id}")
async def pomodoro_reward(clerk_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id: 
            return {"message": "ok"}
        
        stats_res = supabase.table("gamification_stats").select("*").eq("user_id", user_id).execute()
        if stats_res.data:
            new_xp = stats_res.data[0]["xp_points"] + 50
            supabase.table("gamification_stats").update({"xp_points": new_xp}).eq("user_id", user_id).execute()
            
        return {"message": "Rewarded 50 XP"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/analytics/{clerk_id}")
async def get_analytics_dashboard(clerk_id: str):
    """
    Returns 100% REAL aggregated data for the Scholar Profile & Analytics.
    No fake or randomly generated data.
    """
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
        
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            raise HTTPException(status_code=404, detail="No users in database")

        # 1. Real Gamification Stats
        stats_res = supabase.table("gamification_stats").select("*").eq("user_id", user_id).execute()
        stats = stats_res.data[0] if stats_res.data else {
            "xp_points": 0, "current_streak": 0, "rank": "Novice", "matches_played": 0, "matches_won": 0
        }

        # 2. Real Notebook Count
        notebooks_res = supabase.table("notebooks").select("id, title, created_at").eq("user_id", user_id).execute()
        notebooks = notebooks_res.data or []
        notebooks_count = len(notebooks)

        # 3. Real Performance & Quiz Attempts (Last 7 Days)
        today = datetime.date.today()
        attempts_res = supabase.table("quiz_attempts").select("is_correct, created_at, quizzes(topic)").eq("user_id", user_id).execute()
        attempts = attempts_res.data or []
        
        daily_stats = defaultdict(lambda: {"correct": 0, "total": 0})
        topic_stats = defaultdict(lambda: {"correct": 0, "total": 0})
        
        for attempt in attempts:
            created_str = attempt.get("created_at")
            if created_str:
                created_at = datetime.datetime.fromisoformat(created_str.replace('Z', '+00:00')).date()
                if (today - created_at).days <= 7:
                    daily_stats[created_at]["total"] += 1
                    if attempt['is_correct']:
                        daily_stats[created_at]["correct"] += 1
                
                topic = attempt.get('quizzes', {}).get('topic')
                if topic:
                    topic_stats[topic]["total"] += 1
                    if attempt['is_correct']:
                        topic_stats[topic]["correct"] += 1

        performance_data = []
        for i in range(7, -1, -1):
            date = today - datetime.timedelta(days=i)
            day_stats = daily_stats.get(date)
            score = (day_stats["correct"] / day_stats["total"] * 100) if day_stats and day_stats["total"] > 0 else 0
            performance_data.append({
                "date": date.strftime("%a"),
                "score": round(score)
            })

        # 4. Topic Mastery Data
        topic_data = []
        for topic, t_stats in topic_stats.items():
            if t_stats["total"] > 0:
                score = (t_stats["correct"] / t_stats["total"]) * 100
                topic_data.append({
                    "topic": topic,
                    "score": round(score),
                    "fullMark": 100
                })
        
        if not topic_data:
            topic_data = [{"topic": "No Quizzes Yet", "score": 0, "fullMark": 100}]

        # 5. Real 24-Week / 168-Day Activity Heatmap
        activity_counts = defaultdict(int)
        
        # Count quizzes
        for attempt in attempts:
            created_str = attempt.get("created_at")
            if created_str:
                created_at = datetime.datetime.fromisoformat(created_str.replace('Z', '+00:00')).date()
                activity_counts[created_at] += 1
            
        # Count notebooks
        for nb in notebooks:
            created_str = nb.get("created_at")
            if created_str:
                created_at = datetime.datetime.fromisoformat(created_str.replace('Z', '+00:00')).date()
                activity_counts[created_at] += 2
                
        # Count chat messages
        notebook_ids = [nb['id'] for nb in notebooks]
        if notebook_ids:
            messages_res = supabase.table("messages").select("created_at").in_("notebook_id", notebook_ids).execute()
            if messages_res.data:
                for msg in messages_res.data:
                    created_str = msg.get("created_at")
                    if created_str:
                        created_at = datetime.datetime.fromisoformat(created_str.replace('Z', '+00:00')).date()
                        activity_counts[created_at] += 1

        # Generate 168 days (24 weeks) real timeline
        heatmap_days = []
        for i in range(167, -1, -1):
            day_date = today - datetime.timedelta(days=i)
            count = activity_counts.get(day_date, 0)
            
            intensity = 0
            if count >= 6:
                intensity = 3
            elif count >= 3:
                intensity = 2
            elif count >= 1:
                intensity = 1
                
            heatmap_days.append({
                "id": 167 - i,
                "date": day_date.strftime("%Y-%m-%d"),
                "count": count,
                "intensity": intensity
            })

        # 6. Real Badges Computed Dynamically from Actual User Milestones
        xp = stats.get("xp_points", 0)
        wins = stats.get("matches_won", 0)
        streak = stats.get("current_streak", 0)
        
        real_badges = [
            {
                "id": "b1",
                "name": "First Step",
                "icon": "🌱",
                "desc": "Upload your first course syllabus or research PDF",
                "unlocked": notebooks_count >= 1,
                "date": "Unlocked" if notebooks_count >= 1 else "Locked (0/1 Notebooks)"
            },
            {
                "id": "b2",
                "name": "Novice Scholar",
                "icon": "⚡",
                "desc": "Accumulate at least 100 XP through study drills",
                "unlocked": xp >= 100,
                "date": f"Unlocked ({xp} XP)" if xp >= 100 else f"Locked ({xp}/100 XP)"
            },
            {
                "id": "b3",
                "name": "Arena Gladiator",
                "icon": "⚔️",
                "desc": "Claim your first victory in the Scholar Battle Arena",
                "unlocked": wins >= 1,
                "date": f"Unlocked ({wins} Wins)" if wins >= 1 else "Locked (0/1 Arena Win)"
            },
            {
                "id": "b4",
                "name": "Spaced Prodigy",
                "icon": "🧠",
                "desc": "Maintain an active 3-day study streak",
                "unlocked": streak >= 3,
                "date": f"Unlocked ({streak} Days)" if streak >= 3 else f"Locked ({streak}/3 Days Streak)"
            },
            {
                "id": "b5",
                "name": "Archivist Master",
                "icon": "📚",
                "desc": "Ingest and organize 5+ academic notebooks",
                "unlocked": notebooks_count >= 5,
                "date": f"Unlocked ({notebooks_count} Notebooks)" if notebooks_count >= 5 else f"Locked ({notebooks_count}/5 Notebooks)"
            },
            {
                "id": "b6",
                "name": "Sage Grandmaster",
                "icon": "👑",
                "desc": "Attain Grandmaster status with 1,000+ XP",
                "unlocked": xp >= 1000,
                "date": f"Unlocked ({xp} XP)" if xp >= 1000 else f"Locked ({xp}/1,000 XP)"
            }
        ]

        return {
            "stats": stats,
            "notebooks_count": notebooks_count,
            "performanceData": performance_data,
            "topicData": topic_data,
            "heatmapData": heatmap_days,
            "badges": real_badges
        }

    except Exception as e:
        print(f"Error fetching analytics: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/srs/{clerk_id}")
async def get_srs_flashcards(clerk_id: str):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
        
    try:
        user_id = get_db_user_id(clerk_id)
        if not user_id:
            return {"flashcards": []}

        # Fetch due reviews
        res = supabase.table("srs_reviews").select("*").eq("user_id", user_id).lte("next_review_date", "now()").execute()
        reviews = res.data or []
        
        if not reviews:
            return {"flashcards": []}
            
        chunk_ids = [r["chunk_id"] for r in reviews if r.get("chunk_id")]
        chunks_map = {}
        if chunk_ids:
            chunks_res = supabase.table("chunks").select("id, content, source_id, sources(filename)").in_("id", chunk_ids).execute()
            for c in (chunks_res.data or []):
                chunks_map[c["id"]] = c
                
        flashcards = []
        for r in reviews:
            chunk = chunks_map.get(r.get("chunk_id"))
            if not chunk: continue
            
            content = chunk.get("content", "").strip()
            if not content: continue
            
            lines = [l.strip() for l in content.split("\n") if len(l.strip()) > 15]
            
            # handle sources structure robustly
            title = "Concept Review"
            sources = chunk.get("sources")
            if isinstance(sources, dict):
                title = sources.get("filename", "Concept Review")
            elif isinstance(sources, list) and len(sources) > 0:
                title = sources[0].get("filename", "Concept Review")
            
            front = lines[0] if lines else f"Key concept from {title}"
            back = "\n".join(lines[1:4]) if len(lines) > 1 else content[:200] + "..."
            
            flashcards.append({
                "id": r["id"],
                "topic": title.replace(".pdf", "").replace("_", " "),
                "front": front,
                "back": back,
                "interval": r.get("interval_days", 1)
            })
            
        return {"flashcards": flashcards}
    except Exception as e:
        print(f"Error fetching SRS flashcards: {e}")
        raise HTTPException(status_code=500, detail=str(e))

class SM2Review(BaseModel):
    review_id: str
    grade: int # 0-5

@router.post("/srs/review/{clerk_id}")
async def submit_sm2_review(clerk_id: str, reviews: list[SM2Review]):
    if not supabase:
        raise HTTPException(status_code=500, detail="Database connection failed")
        
    try:
        for rev in reviews:
            # fetch current state
            res = supabase.table("srs_reviews").select("*").eq("id", rev.review_id).execute()
            if not res.data: continue
            
            row = res.data[0]
            
            # Simplified SM-2 logic adapting to current schema (interval_days)
            current_interval = row.get("interval_days", 1)
            if rev.grade < 3:
                new_interval = 1
            elif rev.grade == 3:
                new_interval = max(1, int(current_interval * 1.5))
            else:
                new_interval = max(1, int(current_interval * 2.5))
                
            next_date = (datetime.datetime.now() + datetime.timedelta(days=new_interval)).isoformat()
            
            update_payload = {
                "interval_days": new_interval,
                "next_review_date": next_date
            }
            supabase.table("srs_reviews").update(update_payload).eq("id", rev.review_id).execute()
            
        return {"message": "SM-2 Reviews updated"}
    except Exception as e:
        print(f"Error updating SM-2: {e}")
        raise HTTPException(status_code=500, detail=str(e))

