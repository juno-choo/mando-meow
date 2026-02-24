# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Vite dev server on http://localhost:5173
npm run build      # Production build
npm run lint       # ESLint
npm run preview    # Preview production build

# TTS server (required for audio on user-logged phrases)
pipeline/.venv/bin/python pipeline/tts_server.py   # FastAPI on port 8000

# Recreate Python venv if needed
python3 -m venv pipeline/.venv
pipeline/.venv/bin/pip install -r pipeline/requirements.txt
```

## Environment

`.env` at project root (gitignored):
```
VITE_SUPABASE_URL=https://eqfovlekxspxtbfqjydu.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

`VITE_` vars are exposed to the browser. `SUPABASE_SERVICE_ROLE_KEY` is used only by the Python TTS server — it must never reach the frontend.

## Architecture

**Two-process dev setup:** The React app and the TTS server are separate processes. Run both simultaneously for full functionality. The app works without the TTS server — audio for new phrases falls back to the browser's Web Speech API (`zh-CN`).

**Data layer:** `src/App.jsx` fetches both Supabase tables on mount in parallel, then merges them into a single deck via `mergePhrases()`. `phrases` (99 pre-built rows, SELECT-only RLS) and `learned_phrases` (user-added, SELECT + INSERT RLS). Category filtering and navigation operate entirely on the merged in-memory array — there are no per-view Supabase queries.

**Audio playback:** `Flashcard.jsx` auto-plays audio when a card flips. It tries `phrase.audio_path` (a public Supabase Storage URL) first; if absent or broken, it falls back to `window.speechSynthesis` with voice `zh-CN`. The `key` prop on `<Flashcard>` includes `audio_path` so the component remounts when audio becomes available after a TTS upload.

**TTS flow for user phrases:** `ManualInput.jsx` inserts into `learned_phrases` via the anon key, then POSTs `{ id, chinese }` to `http://localhost:8000/generate`. The TTS server generates the MP3, uploads it to the `audio` bucket as `learned-{id}.mp3` using the service role key, then UPDATEs `audio_path` in `learned_phrases`. The frontend reflects new audio on the next card view.

**Supabase Storage:** Bucket `audio` is public. Pipeline phrases use slugified English filenames (`hello.mp3`). User phrases use `learned-{uuid}.mp3`. `audio_path` values stored in the DB are full public URLs.

**No auth:** Intentional MVP decision. `learned_phrases` is publicly readable and insertable by anyone who has the URL. See HANDOFF.md for the upgrade path if multi-user support is needed.

**`supabase_setup.sql`** — schema reference only. It was already applied to the live project. Do not re-run it without dropping tables first.
