"""
MandoMeow Content Pipeline
---------------------------
Reads chinese_survival_phrases.csv, generates MP3 audio for each phrase
using edge-tts, uploads audio to Supabase Storage, and upserts phrase
rows into the Supabase `phrases` table.

Usage:
    python pipeline/generate_audio.py

Requires .env in project root:
    SUPABASE_URL=...
    SUPABASE_SERVICE_ROLE_KEY=...  (service role key for storage uploads)
"""

import asyncio
import csv
import os
import re
from pathlib import Path

import edge_tts
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL") or os.environ["VITE_SUPABASE_URL"]
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
BUCKET = "audio"
VOICE = "zh-CN-XiaoxiaoNeural"
CSV_PATH = Path(__file__).parent.parent / "chinese_survival_phrases.csv"
AUDIO_DIR = Path(__file__).parent / "audio_files"


def slugify(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s]+", "-", text.strip())
    return text


async def generate_mp3(chinese: str, out_path: Path) -> None:
    communicate = edge_tts.Communicate(chinese, VOICE)
    await communicate.save(str(out_path))


def upload_to_storage(client, local_path: Path, storage_path: str) -> str:
    with open(local_path, "rb") as f:
        data = f.read()
    client.storage.from_(BUCKET).upload(
        path=storage_path,
        file=data,
        file_options={"content-type": "audio/mpeg", "upsert": "true"},
    )
    result = client.storage.from_(BUCKET).get_public_url(storage_path)
    return result


async def main():
    AUDIO_DIR.mkdir(exist_ok=True)
    client = create_client(SUPABASE_URL, SUPABASE_KEY)

    rows = []
    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rows.append(row)

    print(f"Processing {len(rows)} phrases...")

    for i, row in enumerate(rows, 1):
        english = row["English"].strip()
        chinese = row["Chinese"].strip()
        pinyin = row["Pinyin"].strip()
        category = row.get("Category", "").strip() or None

        slug = slugify(english)
        filename = f"{slug}.mp3"
        local_path = AUDIO_DIR / filename
        storage_path = filename

        # Generate audio
        if not local_path.exists():
            print(f"[{i}/{len(rows)}] Generating audio: {chinese}")
            await generate_mp3(chinese, local_path)
        else:
            print(f"[{i}/{len(rows)}] Audio exists, skipping: {filename}")

        # Upload to Supabase Storage
        print(f"  Uploading {filename}...")
        upload_to_storage(client, local_path, storage_path)

        # Upsert phrase row
        client.table("phrases").upsert(
            {
                "english": english,
                "chinese": chinese,
                "pinyin": pinyin,
                "category": category,
                "audio_path": storage_path,
            },
            on_conflict="english",
        ).execute()

    print("Done! All phrases uploaded.")


if __name__ == "__main__":
    asyncio.run(main())
