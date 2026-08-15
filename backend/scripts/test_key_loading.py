import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.gemini_manager import gemini_manager
print(f"Gemini Manager API Keys length: {len(gemini_manager.keys)}")
if gemini_manager.keys:
    print(f"Active Key: {gemini_manager.keys[gemini_manager.active_index][:10]}...")
