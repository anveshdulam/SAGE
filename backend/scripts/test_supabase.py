import sys
from pathlib import Path

from app.core.config import settings
from supabase import create_client, Client

print(f"URL: {settings.SUPABASE_URL}")
print(f"Key ends with: {settings.SUPABASE_KEY[-5:]}")

try:
    supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
    print("Testing connection...")
    res = supabase.table("users").select("id").limit(1).execute()
    print("Success! Result:", res.data)
except Exception as e:
    print(f"Error: {e}")
