from app.core.config import settings
import os
import threading
from typing import Optional
from google import genai
from dotenv import load_dotenv

# Ensure env vars are loaded
load_dotenv(override=True)

class GeminiClientManager:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super(GeminiClientManager, cls).__new__(cls)
                    cls._instance._initialize()
        return cls._instance

    def _initialize(self):
        self.keys = []
        
        # Load primary key
        primary = os.environ.get("gemini_api_key") or settings.GEMINI_API_KEY
        if primary:
            self.keys.append(primary)
            
        # Load fallback keys sequentially (GEMINI_API_KEY_2, GEMINI_API_KEY_3, etc.)
        idx = 2
        while True:
            key = os.environ.get(f"GEMINI_API_KEY_{idx}") or os.environ.get(f"gemini_api_key_{idx}")
            if key:
                self.keys.append(key)
                idx += 1
            else:
                break
                
        self.active_index = 0
        self._clients = {} # Cache clients by version configuration
        print(f"Gemini Manager Initialized. Found {len(self.keys)} API keys.")
        if self.keys:
            for i, k in enumerate(self.keys):
                print(f"Loaded Key {i}: {k[:10]}...{k[-5:]}")

    def get_client(self, api_version: Optional[str] = None) -> Optional[genai.Client]:
        if not self.keys:
            return None
            
        active_key = self.keys[self.active_index]
        
        # Cache key structure: (active_key, api_version)
        cache_key = (active_key, api_version)
        
        if cache_key not in self._clients:
            with self._lock:
                if cache_key not in self._clients:
                    if api_version:
                        client = genai.Client(api_key=active_key, http_options={'api_version': api_version})
                    else:
                        client = genai.Client(api_key=active_key)
                    self._clients[cache_key] = client
                    
        return self._clients[cache_key]

    def rotate_key(self):
        """Rotates to the next available API key in the list."""
        with self._lock:
            if not self.keys or len(self.keys) <= 1:
                print("WARNING: Cannot rotate Gemini API key. Only 1 key provided.")
                return False
                
            old_index = self.active_index
            self.active_index = (self.active_index + 1) % len(self.keys)
            
            # Clear old clients from cache to prevent memory bloat if rotating frequently
            self._clients.clear()
            
            print(f"CRITICAL: Gemini API Rate Limit Hit! Rotating key from index {old_index} to {self.active_index}.")
            return True

# Export a singleton instance
gemini_manager = GeminiClientManager()
