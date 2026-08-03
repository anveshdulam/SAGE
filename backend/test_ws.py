import asyncio
import websockets
import json

async def simulate_opponent():
    uri = "ws://localhost:8000/api/arena/ws/dummy_user_123"
    async with websockets.connect(uri) as websocket:
        print("Connected! Joining queue...")
        await websocket.send(json.dumps({"type": "join_queue"}))

        while True:
            response = await websocket.recv()
            data = json.loads(response)
            
            if data.get("type") == "match_found":
                print(f"Match found! Playing against {data.get('opponent')}")
                # Wait a bit, then answer a question wrong to lose HP
                await asyncio.sleep(2)
                print("Answering incorrectly...")
                await websocket.send(json.dumps({
                    "type": "answer_submitted",
                    "match_id": data.get("match_id"),
                    "is_correct": False
                }))
            
            elif data.get("type") == "state_update":
                print(f"State Update -> My HP: {data.get('my_hp')}, Enemy HP: {data.get('enemy_hp')}")
                if data.get("my_hp") == 0:
                    print("I lost!")
                    break
                if data.get("enemy_hp") == 0:
                    print("I won!")
                    break

asyncio.run(simulate_opponent())
