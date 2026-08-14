from app.core.config import settings
import os
import requests
import uuid

def generate_audio(text: str, user_id: str):
    """
    Synchronous worker for generating TTS via Deepgram Aura.
    Runs in a background thread to prevent blocking the async event loop.
    """
    deepgram_api_key = settings.DEEPGRAM_API_KEY
    if not deepgram_api_key:
        print("Error: DEEPGRAM_API_KEY not set")
        return

    # Create static audio directory if it doesn't exist
    os.makedirs("static/audio", exist_ok=True)
    
    file_id = f"{user_id}_{uuid.uuid4().hex[:8]}"
    file_path = f"static/audio/{file_id}.mp3"
    
    try:
        response = requests.post(
            "https://api.deepgram.com/v1/speak?model=aura-asteria-en",
            headers={
                "Authorization": f"Token {deepgram_api_key}",
                "Content-Type": "application/json"
            },
            json={"text": text},
            timeout=30.0
        )
        
        if response.status_code == 200:
            with open(file_path, "wb") as f:
                f.write(response.content)
            print(f"Audio successfully generated and saved to {file_path}")
        else:
            print(f"Deepgram TTS error: {response.text}")
    except Exception as e:
        print(f"Exception during TTS generation: {e}")
