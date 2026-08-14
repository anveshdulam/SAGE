from app.core.config import settings
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
import os
import httpx
import struct
import base64
from dotenv import load_dotenv
from app.services.retriever import retrieve_context, retrieve_all_context
from app.prompts.audio_prompt import build_audio_tutor_prompt, build_audio_quiz_prompt
from google import genai
from google.genai import types

load_dotenv(override=True)

router = APIRouter()
deepgram_api_key = settings.DEEPGRAM_API_KEY
from app.services.gemini_manager import gemini_manager
deepgram_api_key = settings.DEEPGRAM_API_KEY

def pcm_to_wav(pcm_data, sample_rate=24000, num_channels=1, sample_width=2):
    """Wraps raw PCM bytes in a WAV header."""
    header = struct.pack(
        '<4sI4s4sIHHIIHH4sI',
        b'RIFF',
        36 + len(pcm_data),
        b'WAVE',
        b'fmt ',
        16,
        1,
        num_channels,
        sample_rate,
        sample_rate * num_channels * sample_width,
        num_channels * sample_width,
        sample_width * 8,
        b'data',
        len(pcm_data)
    )
    return header + pcm_data

@router.post("/{notebook_id}/audio-tutor")
async def audio_tutor(notebook_id: str, audio: UploadFile = File(...), is_quiz: bool = Form(False)):
    if not deepgram_api_key:
        raise HTTPException(status_code=500, detail="Deepgram API key not configured")
    if not gemini_manager.get_client():
        raise HTTPException(status_code=500, detail="Gemini API key not configured")

    try:
        # 1. Transcribe audio using Deepgram via HTTP
        audio_data = await audio.read()
        
        headers = {
            "Authorization": f"Token {deepgram_api_key}",
            "Content-Type": "audio/webm"
        }
        
        params = {
            "model": "nova-2",
            "smart_format": "true"
        }

        async with httpx.AsyncClient() as client:
            dg_response = await client.post(
                "https://api.deepgram.com/v1/listen",
                headers=headers,
                params=params,
                content=audio_data,
                timeout=30.0
            )
            
            if dg_response.status_code == 400:
                # Often caused by empty or extremely short audio from the microphone
                return {"user_transcript": "(inaudible)", "ai_response": "I didn't quite catch that. Could you repeat it?", "audio_base64": None}
            
            dg_response.raise_for_status()
            dg_data = dg_response.json()
            
            user_transcript = dg_data['results']['channels'][0]['alternatives'][0]['transcript']

        if not user_transcript.strip():
            return {"user_transcript": "(inaudible)", "ai_response": "I didn't quite catch that. Could you repeat it?", "audio_base64": None}

        # 2. Retrieve relevant notes
        if is_quiz or not user_transcript.strip() or len(user_transcript.split()) < 3:
            # If it's a quiz, or if the user utterance is very short (like "Start quiz" or "Yes"),
            # retrieve all context to ensure we have the material to ask questions from.
            retrieved_chunks = await retrieve_all_context(notebook_id)
        else:
            retrieved_chunks = await retrieve_context(user_transcript, notebook_id)
            if not retrieved_chunks:
                # Fallback to all context if semantic search returns nothing
                retrieved_chunks = await retrieve_all_context(notebook_id)
        
        # 3. Generate a tutor response using Gemini
        context_text = ""
        for idx, chunk in enumerate(retrieved_chunks):
            content = chunk.get('content', '')
            context_text += f"\n{content}\n"

        if is_quiz:
            prompt = build_audio_quiz_prompt(context_text, user_transcript)
        else:
            prompt = build_audio_tutor_prompt(context_text, user_transcript)
        
        # Always use TTS for audio tutor
        max_retries = 2
        for attempt in range(max_retries):
            client = gemini_manager.get_client()
            try:
                ai_response = await client.aio.models.generate_content(
                    model="gemini-3.1-flash-lite",
                    contents=prompt
                )
                text_response = ai_response.text
                break
            except Exception as e:
                error_msg = str(e)
                if ("429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg) and attempt < max_retries - 1:
                    if gemini_manager.rotate_key():
                        continue
                raise
        audio_base64 = None

        # Generate TTS using Deepgram Aura
        if text_response:
            async with httpx.AsyncClient() as client:
                tts_response = await client.post(
                    "https://api.deepgram.com/v1/speak?model=aura-asteria-en",
                    headers={
                        "Authorization": f"Token {deepgram_api_key}",
                        "Content-Type": "application/json"
                    },
                    json={"text": text_response},
                    timeout=30.0
                )
                
                if tts_response.status_code == 200:
                    audio_base64 = base64.b64encode(tts_response.content).decode('utf-8')
                else:
                    print(f"Deepgram TTS error: {tts_response.text}")

        return {
            "user_transcript": user_transcript,
            "ai_response": text_response or "(No response generated)",
            "audio_base64": audio_base64
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Error in audio_tutor: {e}")
        raise HTTPException(status_code=500, detail=str(e))
