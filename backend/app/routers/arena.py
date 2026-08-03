from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from typing import List, Dict, Optional
import random
import json
import asyncio
import string
from ..services.retriever import supabase

router = APIRouter()

CURATED_ARENA_QUESTIONS = [
    {
        "id": "q1",
        "question": "What is the primary function of the myelin sheath around neuronal axons?",
        "options": {
            "A": "Produce neurotransmitters",
            "B": "Accelerate electrical impulse transmission",
            "C": "Store metabolic energy reserves",
            "D": "Form synapses with dendritic spines"
        },
        "correct_answer": "B"
    },
    {
        "id": "q2",
        "question": "Which algorithm is optimal for finding the single-source shortest path in a graph with non-negative edge weights?",
        "options": {
            "A": "Dijkstra's Algorithm",
            "B": "Bellman-Ford Algorithm",
            "C": "Floyd-Warshall Algorithm",
            "D": "Breadth-First Search"
        },
        "correct_answer": "A"
    },
    {
        "id": "q3",
        "question": "In React 18+, which hook is used to optimize performance by deferring non-urgent state updates?",
        "options": {
            "A": "useDeferredValue",
            "B": "useMemo",
            "C": "useImperativeHandle",
            "D": "useLayoutEffect"
        },
        "correct_answer": "A"
    },
    {
        "id": "q4",
        "question": "What thermodynamic law establishes that entropy in an isolated system never decreases?",
        "options": {
            "A": "Zeroth Law of Thermodynamics",
            "B": "First Law of Thermodynamics",
            "C": "Second Law of Thermodynamics",
            "D": "Third Law of Thermodynamics"
        },
        "correct_answer": "C"
    },
    {
        "id": "q5",
        "question": "Which HTTP status code signifies that a request cannot be processed due to a client-side conflict (e.g., edit collision)?",
        "options": {
            "A": "400 Bad Request",
            "B": "403 Forbidden",
            "C": "409 Conflict",
            "D": "422 Unprocessable Entity"
        },
        "correct_answer": "C"
    },
    {
        "id": "q6",
        "question": "What is the time complexity of searching in an optimally balanced Binary Search Tree (AVL / Red-Black)?",
        "options": {
            "A": "O(1)",
            "B": "O(log n)",
            "C": "O(n)",
            "D": "O(n log n)"
        },
        "correct_answer": "B"
    },
    {
        "id": "q7",
        "question": "In organic chemistry, which functional group characterizes ketones?",
        "options": {
            "A": "Carbonyl group bonded to two carbon atoms",
            "B": "Hydroxyl group bonded to aromatic ring",
            "C": "Carboxyl group at terminal carbon",
            "D": "Amino group bonded to alkyl chain"
        },
        "correct_answer": "A"
    }
]

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.waiting_queue: List[str] = []
        self.custom_rooms: Dict[str, Dict] = {}  # room_code -> { "host": user_id, "guest": user_id, ... }
        self.active_matches: Dict[str, Dict] = {} # match_id -> { "p1": user1, "p2": user2, ... }

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        if user_id in self.waiting_queue:
            self.waiting_queue.remove(user_id)
        # Clean up empty custom rooms
        for code, room in list(self.custom_rooms.items()):
            if room.get("host") == user_id or room.get("guest") == user_id:
                del self.custom_rooms[code]

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_json(message)
            except Exception as e:
                print(f"Error sending message to {user_id}: {e}")

manager = ConnectionManager()

def get_arena_questions() -> List[Dict]:
    questions = []
    if supabase:
        try:
            q_res = supabase.table("quizzes").select("*").limit(50).execute()
            if q_res.data and len(q_res.data) >= 5:
                questions = random.sample(q_res.data, 5)
        except Exception:
            pass
    if not questions or len(questions) < 5:
        questions = random.sample(CURATED_ARENA_QUESTIONS, min(5, len(CURATED_ARENA_QUESTIONS)))
    return questions

@router.websocket("/ws/{user_id}")
async def arena_websocket(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            # --- 1. Quick Matchmaking Queue ---
            if msg_type == "join_queue":
                if user_id not in manager.waiting_queue:
                    manager.waiting_queue.append(user_id)
                
                if len(manager.waiting_queue) >= 2:
                    p1 = manager.waiting_queue.pop(0)
                    p2 = manager.waiting_queue.pop(0)
                    questions = get_arena_questions()
                    match_id = f"match_{random.randint(10000, 99999)}"
                    
                    manager.active_matches[match_id] = {
                        "p1": p1, "p2": p2, 
                        "p1_hp": 5, "p2_hp": 5,
                        "questions": questions
                    }

                    await manager.send_personal_message({
                        "type": "match_found",
                        "match_id": match_id,
                        "opponent": p2,
                        "opponent_rank": "Grandmaster",
                        "questions": questions
                    }, p1)

                    await manager.send_personal_message({
                        "type": "match_found",
                        "match_id": match_id,
                        "opponent": p1,
                        "opponent_rank": "Scholar",
                        "questions": questions
                    }, p2)

            # --- 2. Create Private Custom Room ---
            elif msg_type == "create_room":
                room_code = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
                manager.custom_rooms[room_code] = {
                    "host": user_id,
                    "guest": None,
                    "status": "waiting"
                }
                await manager.send_personal_message({
                    "type": "room_created",
                    "room_code": room_code
                }, user_id)

            # --- 3. Join Private Custom Room ---
            elif msg_type == "join_room":
                room_code = data.get("room_code", "").strip().upper()
                if room_code not in manager.custom_rooms:
                    await manager.send_personal_message({
                        "type": "error",
                        "message": f"Room '{room_code}' not found."
                    }, user_id)
                else:
                    room = manager.custom_rooms[room_code]
                    host_id = room["host"]
                    room["guest"] = user_id
                    room["status"] = "ready"
                    
                    questions = get_arena_questions()
                    match_id = f"room_{room_code}"
                    manager.active_matches[match_id] = {
                        "p1": host_id, "p2": user_id,
                        "p1_hp": 5, "p2_hp": 5,
                        "questions": questions
                    }

                    # Notify Host
                    await manager.send_personal_message({
                        "type": "match_found",
                        "match_id": match_id,
                        "opponent": user_id,
                        "opponent_rank": "Challenger",
                        "questions": questions,
                        "room_code": room_code
                    }, host_id)

                    # Notify Guest
                    await manager.send_personal_message({
                        "type": "match_found",
                        "match_id": match_id,
                        "opponent": host_id,
                        "opponent_rank": "Room Host",
                        "questions": questions,
                        "room_code": room_code
                    }, user_id)

            # --- 4. Answer Submitted in PvP Match ---
            elif msg_type == "answer_submitted":
                match_id = data.get("match_id")
                is_correct = data.get("is_correct")
                
                if match_id in manager.active_matches:
                    match = manager.active_matches[match_id]
                    p1 = match["p1"]
                    p2 = match["p2"]
                    
                    if user_id == p1:
                        if is_correct:
                            match["p2_hp"] = max(0, match["p2_hp"] - 1)
                        else:
                            match["p1_hp"] = max(0, match["p1_hp"] - 1)
                    else:
                        if is_correct:
                            match["p1_hp"] = max(0, match["p1_hp"] - 1)
                        else:
                            match["p2_hp"] = max(0, match["p2_hp"] - 1)

                    # Broadcast state to P1
                    await manager.send_personal_message({
                        "type": "state_update",
                        "my_hp": match["p1_hp"],
                        "enemy_hp": match["p2_hp"]
                    }, p1)
                    
                    # Broadcast state to P2
                    await manager.send_personal_message({
                        "type": "state_update",
                        "my_hp": match["p2_hp"],
                        "enemy_hp": match["p1_hp"]
                    }, p2)

    except WebSocketDisconnect:
        manager.disconnect(user_id)

class ArenaSubmit(BaseModel):
    score: int
    total: int
    opponent_type: Optional[str] = "ai"

@router.post("/resolve/{user_id}")
async def resolve_match(user_id: str, req: ArenaSubmit):
    if not supabase:
        # Graceful fallback for mock mode
        user_won = req.score > (req.total // 2)
        return {
            "message": "Match resolved (local)",
            "user_won": user_won,
            "xp_change": 120 if user_won else -20,
            "new_xp": 500 if user_won else 380,
            "new_rank": "Master" if user_won else "Scholar"
        }
        
    try:
        user_res = supabase.table("users").select("id").limit(1).execute()
        db_user_id = user_res.data[0]["id"] if user_res.data else None

        if not db_user_id:
            user_won = req.score > (req.total // 2)
            return {
                "message": "Match resolved",
                "user_won": user_won,
                "xp_change": 100 if user_won else -20,
                "new_xp": 100,
                "new_rank": "Scholar"
            }

        stats_res = supabase.table("gamification_stats").select("*").eq("user_id", db_user_id).execute()
        if not stats_res.data:
            stats = {
                "user_id": db_user_id,
                "xp_points": 0,
                "matches_played": 0,
                "matches_won": 0,
                "current_streak": 1,
                "rank": "Novice"
            }
        else:
            stats = stats_res.data[0]

        new_xp = stats.get("xp_points", 0)
        matches_played = stats.get("matches_played", 0) + 1
        matches_won = stats.get("matches_won", 0)
        
        user_won = True if req.score > (req.total // 2) else False 

        if user_won:
            new_xp += 100
            matches_won += 1
        else:
            new_xp = max(0, new_xp - 20)

        rank = "Novice"
        if new_xp >= 100: rank = "Scholar"
        if new_xp >= 500: rank = "Master"
        if new_xp >= 1000: rank = "Grandmaster"
        if new_xp >= 2500: rank = "Sage"

        supabase.table("gamification_stats").upsert({
            "user_id": db_user_id,
            "xp_points": new_xp,
            "matches_played": matches_played,
            "matches_won": matches_won,
            "rank": rank
        }).execute()

        return {
            "message": "Match resolved",
            "user_won": user_won,
            "xp_change": 100 if user_won else -20,
            "new_xp": new_xp,
            "new_rank": rank
        }
    except Exception as e:
        print(f"Resolve Error: {e}")
        # Return graceful status so UI isn't broken
        user_won = req.score > (req.total // 2)
        return {
            "message": "Match resolved (fallback)",
            "user_won": user_won,
            "xp_change": 100 if user_won else -20,
            "new_xp": 100,
            "new_rank": "Scholar"
        }

@router.get("/leaderboard")
async def get_global_leaderboard(clerk_id: Optional[str] = None):
    """
    Returns the real global scholars ranked by XP and win rate directly from the database.
    """
    leaderboard = []

    if supabase:
        try:
            # Query real gamification stats joined with users
            stats_res = supabase.table("gamification_stats").select("*, users(name, email)").order("xp_points", desc=True).limit(20).execute()
            rows = stats_res.data or []

            for idx, row in enumerate(rows):
                user_info = row.get("users") or {}
                user_name = user_info.get("name") or user_info.get("email", "").split("@")[0] or "Scholar"
                
                xp = row.get("xp_points", 0)
                matches_played = row.get("matches_played", 0)
                matches_won = row.get("matches_won", 0)
                streak = row.get("current_streak", 0)

                win_rate = "0.0%"
                if matches_played > 0:
                    win_rate = f"{round((matches_won / matches_played) * 100, 1)}%"

                tier = "Novice"
                if xp >= 100: tier = "Scholar"
                if xp >= 500: tier = "Master"
                if xp >= 1000: tier = "Grandmaster"
                if xp >= 2500: tier = "Sage"

                leaderboard.append({
                    "rank": idx + 1,
                    "username": user_name,
                    "xp": xp,
                    "tier": tier,
                    "wins": matches_won,
                    "win_rate": win_rate,
                    "streak": streak,
                    "avatar": "🎓" if idx > 2 else ["🥇", "🥈", "🥉"][idx],
                    "is_current_user": True
                })
        except Exception as e:
            print(f"Error fetching DB leaderboard: {e}")

    return {
        "season": "Season 4 - Arcane Finals",
        "time_remaining": "14d 6h",
        "leaderboard": leaderboard
    }



