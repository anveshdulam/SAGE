import asyncio
import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.mindmap_gen import generate_mindmap
from dotenv import load_dotenv

load_dotenv(override=True)

async def test():
    chunks = [
        "Data operations include inserting, updating, and deleting records.",
        "Inserting adds a new record to the database.",
        "Updating modifies an existing record.",
        "Deleting removes a record entirely."
    ]
    try:
        res = await generate_mindmap(chunks)
        with open("mindmap_output.json", "w", encoding="utf-8") as f:
            f.write(res)
        print("Output written to mindmap_output.json")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(test())
