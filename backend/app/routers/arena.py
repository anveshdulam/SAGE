from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from typing import List, Dict, Optional
import random
import json
import asyncio
import string
from ..services.retriever import supabase

router = APIRouter()

CURATED_ARENA_QUESTIONS = {
    "Data Structures & Algorithms": [
        {
            "id": "dsa1",
            "question": "What is the time complexity of searching in an optimally balanced Binary Search Tree (AVL / Red-Black)?",
            "options": {"A": "O(1)", "B": "O(log n)", "C": "O(n)", "D": "O(n log n)"},
            "correct_answer": "B"
        },
        {
            "id": "dsa2",
            "question": "Which algorithm is optimal for finding the single-source shortest path in a graph with non-negative edge weights?",
            "options": {"A": "Dijkstra's Algorithm", "B": "Bellman-Ford Algorithm", "C": "Floyd-Warshall Algorithm", "D": "Breadth-First Search"},
            "correct_answer": "A"
        },
        {
            "id": "dsa3",
            "question": "In a max-heap, where is the largest element located?",
            "options": {"A": "At the root", "B": "At the deepest leaf", "C": "At the middle level", "D": "It depends on the insertion order"},
            "correct_answer": "A"
        }
    ],
    "Object-Oriented Programming (C++)": [
        {
            "id": "oop1",
            "question": "Which C++ concept allows a function or class to operate with generic types?",
            "options": {"A": "Polymorphism", "B": "Inheritance", "C": "Templates", "D": "Virtual Functions"},
            "correct_answer": "C"
        },
        {
            "id": "oop2",
            "question": "What does a pure virtual function signify in C++?",
            "options": {"A": "The function cannot be overridden", "B": "The class becomes an abstract base class", "C": "The function returns exactly zero", "D": "The function takes no arguments"},
            "correct_answer": "B"
        },
        {
            "id": "oop3",
            "question": "Which access specifier ensures that members are accessible within the class and its derived classes, but not outside?",
            "options": {"A": "private", "B": "protected", "C": "public", "D": "internal"},
            "correct_answer": "B"
        }
    ],
    "Database Management Systems": [
        {
            "id": "dbms1",
            "question": "In a relational database, which normal form (NF) ensures that every non-prime attribute is fully functionally dependent on the primary key?",
            "options": {"A": "First Normal Form (1NF)", "B": "Second Normal Form (2NF)", "C": "Third Normal Form (3NF)", "D": "Boyce-Codd Normal Form (BCNF)"},
            "correct_answer": "B"
        },
        {
            "id": "dbms2",
            "question": "Which SQL command is DDL (Data Definition Language)?",
            "options": {"A": "SELECT", "B": "UPDATE", "C": "CREATE", "D": "INSERT"},
            "correct_answer": "C"
        },
        {
            "id": "dbms3",
            "question": "What does ACID stand for in database transaction properties?",
            "options": {"A": "Atomicity, Consistency, Isolation, Durability", "B": "Accuracy, Completeness, Isolation, Dependency", "C": "Atomicity, Concurrency, Integrity, Durability", "D": "Authorization, Consistency, Isolation, Distribution"},
            "correct_answer": "A"
        }
    ],
    "Calculus & Mathematics": [
        {
            "id": "calc1",
            "question": "What does the gradient of a scalar field represent?",
            "options": {"A": "The curl of the vector field", "B": "The direction of greatest rate of increase", "C": "The divergence of the field", "D": "The area under the curve"},
            "correct_answer": "B"
        },
        {
            "id": "calc2",
            "question": "What is the integral of e^x?",
            "options": {"A": "x e^x", "B": "e^x + C", "C": "e^x / x", "D": "ln(x)"},
            "correct_answer": "B"
        },
        {
            "id": "calc3",
            "question": "Which rule is used to evaluate the limit of a quotient when both the numerator and denominator approach zero?",
            "options": {"A": "Product Rule", "B": "Chain Rule", "C": "L'Hôpital's Rule", "D": "Quotient Rule"},
            "correct_answer": "C"
        }
    ],
    "Engineering Physics": [
        {
            "id": "phy1",
            "question": "What thermodynamic law establishes that entropy in an isolated system never decreases?",
            "options": {"A": "Zeroth Law", "B": "First Law", "C": "Second Law", "D": "Third Law"},
            "correct_answer": "C"
        },
        {
            "id": "phy2",
            "question": "According to quantum mechanics, what principle states that position and momentum cannot be precisely measured simultaneously?",
            "options": {"A": "Pauli Exclusion Principle", "B": "Heisenberg Uncertainty Principle", "C": "Bohr's Complementarity", "D": "Schrödinger Equation"},
            "correct_answer": "B"
        },
        {
            "id": "phy3",
            "question": "What is the primary function of a semiconductor diode?",
            "options": {"A": "Amplify signals", "B": "Store charge", "C": "Allow current flow in only one direction", "D": "Step down voltage"},
            "correct_answer": "C"
        }
    ]
}

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        # Changed to Dict[str, List[str]] to support domain queues
        self.waiting_queue: Dict[str, List[str]] = {}
        self.custom_rooms: Dict[str, Dict] = {}  # room_code -> { "host": user_id, "guest": user_id, ... }
        self.active_matches: Dict[str, Dict] = {} # match_id -> { "p1": user1, "p2": user2, ... }

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        
        for domain, queue in self.waiting_queue.items():
            if user_id in queue:
                queue.remove(user_id)
                
        # Clean up empty custom rooms
        for code, room in list(self.custom_rooms.items()):
            if room.get("host") == user_id or room.get("guest") == user_id:
                del self.custom_rooms[code]
                
    async def _ai_challenger_wait(self, user_id: str, domain: str):
        # Wait for user configured time (30 seconds)
        await asyncio.sleep(30)
        
        # Check if user is still exactly in this domain queue waiting
        if domain in self.waiting_queue and user_id in self.waiting_queue[domain]:
            self.waiting_queue[domain].remove(user_id)
            
            ai_id = f"ai_challenger_{random.randint(100, 999)}"
            questions = get_arena_questions(domain)
            match_id = f"match_{random.randint(10000, 99999)}"
            
            self.active_matches[match_id] = {
                "p1": user_id, 
                "p2": ai_id, 
                "p1_hp": 5, 
                "p2_hp": 5,
                "questions": questions,
                "is_ai_match": True
            }

            await self.send_personal_message({
                "type": "match_found",
                "match_id": match_id,
                "opponent": ai_id,
                "opponent_rank": "AI Challenger",
                "questions": questions
            }, user_id)
            
            # Start AI playing loop
            asyncio.create_task(self._ai_answer_loop(match_id, ai_id))

    async def _ai_answer_loop(self, match_id: str, ai_id: str):
        while match_id in self.active_matches:
            match = self.active_matches[match_id]
            if match["p1_hp"] == 0 or match["p2_hp"] == 0:
                break
                
            # Random wait (simulating AI thinking speed between 10s and 25s for 30s duel)
            await asyncio.sleep(random.uniform(10, 25))
            
            # Ensure match is still valid
            if match_id not in self.active_matches:
                break
                
            # Simulate accuracy (80% correct)
            is_correct = random.random() < 0.8
            if is_correct:
                match["p1_hp"] = max(0, match["p1_hp"] - 1)
            else:
                match["p2_hp"] = max(0, match["p2_hp"] - 1)
                
            p1_id = match["p1"]
            await self.send_personal_message({
                "type": "state_update",
                "my_hp": match["p1_hp"],
                "enemy_hp": match["p2_hp"]
            }, p1_id)

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_json(message)
            except Exception as e:
                print(f"Error sending message to {user_id}: {e}")

manager = ConnectionManager()

def get_arena_questions(domain: str) -> List[Dict]:
    questions = []
    
    # First try fetching from database (if they have generated custom quizzes for this domain)
    if supabase:
        try:
            q_res = supabase.table("quizzes").select("*").eq("topic", domain).limit(50).execute()
            if q_res.data and len(q_res.data) >= 5:
                questions = random.sample(q_res.data, 5)
        except Exception:
            pass
            
    # Fallback to hardcoded curriculum
    if not questions or len(questions) < 5:
        domain_pool = CURATED_ARENA_QUESTIONS.get(domain, CURATED_ARENA_QUESTIONS["Data Structures & Algorithms"])
        # If pool has less than 5, sample what we can, otherwise 5
        questions = random.sample(domain_pool, min(5, len(domain_pool)))
    return questions

@router.websocket("/ws/{user_id}")
async def arena_websocket(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")

            # --- 1. Quick Matchmaking Queue (Domain Based) ---
            if msg_type == "join_queue":
                domain = data.get("domain", "Data Structures & Algorithms")
                if domain not in manager.waiting_queue:
                    manager.waiting_queue[domain] = []
                    
                if user_id not in manager.waiting_queue[domain]:
                    manager.waiting_queue[domain].append(user_id)
                    # Spawn AI Challenger wait task
                    asyncio.create_task(manager._ai_challenger_wait(user_id, domain))
                
                if len(manager.waiting_queue[domain]) >= 2:
                    p1 = manager.waiting_queue[domain].pop(0)
                    p2 = manager.waiting_queue[domain].pop(0)
                    questions = get_arena_questions(domain)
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
                domain = data.get("domain", "Data Structures & Algorithms")
                manager.custom_rooms[room_code] = {
                    "host": user_id,
                    "guest": None,
                    "status": "waiting",
                    "domain": domain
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
                    domain = room.get("domain", "Data Structures & Algorithms")
                    room["guest"] = user_id
                    room["status"] = "ready"
                    
                    questions = get_arena_questions(domain)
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
                    
                    # Broadcast state to P2 (if not AI)
                    if not match.get("is_ai_match") or p2 != "ai_challenger":
                        try:
                            await manager.send_personal_message({
                                "type": "state_update",
                                "my_hp": match["p2_hp"],
                                "enemy_hp": match["p1_hp"]
                            }, p2)
                        except Exception:
                            pass

    except WebSocketDisconnect:
        manager.disconnect(user_id)

class ArenaSubmit(BaseModel):
    score: int
    total: int
    opponent_type: Optional[str] = "ai"
    domain: Optional[str] = "General"

@router.post("/resolve/{user_id}")
async def resolve_match(user_id: str, req: ArenaSubmit):
    if not supabase:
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

        # Full Gamification Resolve (same as before)
        stats_res = supabase.table("gamification_stats").select("*").eq("user_id", db_user_id).execute()
        
        user_won = req.score > (req.total // 2)
        xp_gained = 150 if user_won else 10
        if req.opponent_type == "human" and user_won:
            xp_gained = 200 # Extra XP for beating humans
            
        if stats_res.data:
            stats = stats_res.data[0]
            new_xp = stats["xp_points"] + xp_gained
            matches_played = stats["matches_played"] + 1
            matches_won = stats["matches_won"] + (1 if user_won else 0)
            
            rank = "Novice"
            if new_xp >= 200: rank = "Scholar"
            if new_xp >= 1000: rank = "Master"
            if new_xp >= 3000: rank = "Grandmaster"
            if new_xp >= 7000: rank = "Sage"

            res = supabase.table("gamification_stats").update({
                "xp_points": new_xp,
                "rank": rank,
                "matches_played": matches_played,
                "matches_won": matches_won
            }).eq("user_id", db_user_id).execute()
            
            return {
                "message": "Match resolved",
                "user_won": user_won,
                "xp_change": xp_gained,
                "new_xp": new_xp,
                "new_rank": rank
            }
        else:
            res = supabase.table("gamification_stats").insert({
                "user_id": db_user_id,
                "xp_points": xp_gained,
                "rank": "Novice",
                "matches_played": 1,
                "matches_won": 1 if user_won else 0
            }).execute()
            return {
                "message": "Match resolved",
                "user_won": user_won,
                "xp_change": xp_gained,
                "new_xp": xp_gained,
                "new_rank": "Novice"
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
