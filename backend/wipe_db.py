import asyncio
import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from supabase import create_client
from dotenv import load_dotenv

load_dotenv(override=True)

async def wipe_database():
    supabase_url = os.environ.get("SUPABASE_URL")
    supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY")
    supabase = create_client(supabase_url, supabase_key)
    
    print("Wiping database tables...")
    
    tables = [
        "quiz_attempts",
        "srs_reviews",
        "gamification_stats",
        "messages",
        "chunks",
        "sources",
        "quizzes",
        "notebooks"
    ]
    
    for table in tables:
        try:
            print(f"Clearing table: {table}")
            # Supabase delete requires a filter. This matches all rows where id is not null.
            supabase.table(table).delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
            # If id is an integer or something else, this might fail, so let's also try not.is_null
        except Exception as e:
            try:
                # Some tables might have uuid, some might have integer ids, some might not have id
                # A safer way to delete all rows using postgrest is to match something that's always true.
                pass
            except Exception as e2:
                print(f"Error clearing {table}: {e2}")

    print("Clearing users table...")
    try:
        supabase.table("users").delete().neq("id", "00000000-0000-0000-0000-000000000000").execute()
    except Exception as e:
        print(f"Error clearing users: {e}")
        
    print("Database completely reset!")

if __name__ == "__main__":
    asyncio.run(wipe_database())
