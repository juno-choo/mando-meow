"""
MandoMeow TTS Server
--------------------
Local FastAPI server that generates audio for a newly logged phrase,
uploads the MP3 to Supabase Storage, and writes the audio_path back
to the learned_phrases row.

Run with:
    pipeline/.venv/bin/python pipeline/tts_server.py
"""

import os
import tempfile

import edge_tts
import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL") or os.environ["VITE_SUPABASE_URL"]
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
BUCKET = "audio"
VOICE = "zh-CN-XiaoxiaoNeural"

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)

db = create_client(SUPABASE_URL, SUPABASE_KEY)


class GenerateRequest(BaseModel):
    phrase_id: int
    text: str


@app.post("/generate")
async def generate(req: GenerateRequest):
    filename = f"learned-{req.phrase_id}.mp3"

    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
        tmp_path = f.name

    try:
        communicate = edge_tts.Communicate(req.text, VOICE)
        await communicate.save(tmp_path)

        with open(tmp_path, "rb") as f:
            audio_bytes = f.read()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS generation failed: {e}")
    finally:
        os.unlink(tmp_path)

    db.storage.from_(BUCKET).upload(
        path=filename,
        file=audio_bytes,
        file_options={"content-type": "audio/mpeg", "upsert": "true"},
    )

    db.table("learned_phrases").update({"audio_path": filename}).eq("id", req.phrase_id).execute()

    return {"audio_path": filename}


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")
