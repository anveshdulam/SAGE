import asyncio
import websockets
import json

async def simulate_opponent_2():
    uri = "ws://localhost:8000/api/arena/ws/dummy_user_456"
    async with websockets.connect(uri) as websocket:
        print("Player 2: Connected! Joining queue...")
        await websocket.send(json.dumps({"type": "join_queue"}))

        while True:
            response = await websocket.recv()
            data = json.loads(response)
            
            if data.get("type") == "match_found":
                print(f"Player 2: Match found! Playing against {data.get('opponent')}")
                await asyncio.sleep(4)
                print("Player 2: Answering correctly!")
                await websocket.send(json.dumps({
                    "type": "answer_submitted",
                    "match_id": data.get("match_id"),
                    "is_correct": True
                }))
            
            elif data.get("type") == "state_update":
                print(f"Player 2 State Update -> My HP: {data.get('my_hp')}, Enemy HP: {data.get('enemy_hp')}")
                if data.get("my_hp") == 0:
                    print("Player 2: I lost!")
                    break
                if data.get("enemy_hp") == 0:
                    print("Player 2: I won!")
                    break

asyncio.run(simulate_opponent_2())
