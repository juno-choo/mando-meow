# MandoMeow — Project Handoff

**Date:** 2026-02-23
**Status:** MVP complete, not yet pushed to GitHub

---

## How to Pick Up

These are the immediate next steps in priority order:

1. **Create the GitHub repo** — Go to github.com, sign in as `juno-choo`, and create a new public (or private) repo named `mando-meow`. Do not initialize it with a README. Then run `git push -u origin main` from the project root.

2. **Add your `.env` file** — The `.env` file is gitignored and will not be in the repo. You need to recreate it at `/Users/juno/mando-meow/.env` with the three keys listed in the Environment section below before running anything.

3. **Run the app locally** — Open two terminals:
   - Terminal 1: `npm run dev` (Vite dev server on port 5173)
   - Terminal 2: `pipeline/.venv/bin/python pipeline/tts_server.py` (TTS server on port 8000)

4. **Verify it works** — Open `http://localhost:5173`, browse the 99 pre-built phrases, try flipping cards, check that audio plays, and log a new phrase via the "Log Phrase" button.

---

## What This Project Is

MandoMeow is a personal single-user web app for practicing conversational Mandarin Chinese survival phrases. It presents flashcards — English on the front, Chinese characters + Pinyin on the back — and auto-plays audio on flip. Users can also log their own phrases through a form, which saves them to the database and generates audio via a local TTS server.

**Stack:**
- Frontend: Vite + React (`src/`)
- Backend: Supabase (Postgres database + Storage bucket)
- Content pipeline: Python (`pipeline/`)
- Audio: Microsoft edge-tts via a local FastAPI server

**Supabase project:** `mandomeow` under org `juno-choo's Org`
**Supabase URL:** `https://eqfovlekxspxtbfqjydu.supabase.co`

---

## What Was Built

### Frontend (Vite + React)

A full flashcard app with three main views:

- **Flashcard view** — Cards show English text on the front. Tapping flips the card to reveal Chinese characters, Pinyin, and auto-plays audio from Supabase Storage. If no audio file exists, it falls back to the browser's Web Speech API using the `zh-CN` voice. Prev/next navigation moves through filtered cards.

- **Category sidebar** — A vertical left-panel nav listing all categories in alphabetical order. Clicking a category filters the flashcard deck. Both pre-built (`phrases` table) and user-logged (`learned_phrases` table) categories appear here. User-logged phrases that skipped the category field appear under `My Phrases`.

- **Log Phrase view** — A form where users can add new phrases. Fields: Chinese (required), English (optional), Pinyin (optional), Category dropdown (optional, defaults to `My Phrases`). If optional fields are left blank, a confirmation bubble prompts the user before saving. On save, the phrase is inserted into `learned_phrases` and a request is sent to the local TTS server to generate audio.

Both database tables are fetched on load and merged into a single flashcard deck.

### Database (Supabase Postgres)

Two tables, both in production:

**`phrases`** — 99 pre-built phrases loaded by the content pipeline.
- Columns: `id`, `english`, `chinese`, `pinyin`, `category`, `audio_path`, `created_at`
- RLS: public SELECT only (read-only)

**`learned_phrases`** — User-logged phrases.
- Columns: `id`, `chinese`, `english`, `pinyin`, `category`, `audio_path`, `learned_at`, `notes`
- RLS: public SELECT + INSERT (no UPDATE or DELETE)
- `category` defaults to `'My Phrases'` at the database level

The full schema is in `supabase_setup.sql` in the project root. It was already run once — do not re-run it against the live project without dropping tables first.

### Storage (Supabase Storage)

Bucket name: `audio` (public bucket)

- Pipeline phrases: stored as slugified English, e.g. `hello.mp3`, `thank-you.mp3`
- User-logged phrases: stored as `learned-{id}.mp3` where `id` is the UUID from `learned_phrases`

All 99 pipeline audio files are already uploaded. The bucket is public, so `audio_path` values in the database are direct URLs.

### Content Pipeline (`pipeline/generate_audio.py`)

A one-time batch script that:
1. Reads `chinese_survival_phrases.csv` (99 phrases, columns: english, chinese, pinyin, category)
2. Generates MP3s using `edge-tts` with voice `zh-CN-XiaoxiaoNeural`
3. Uploads each MP3 to the `audio` Supabase Storage bucket
4. Upserts each row into the `phrases` table

This was already run successfully. All 99 phrases have audio. You would only re-run this if you rebuilt the pipeline phrases from scratch.

### TTS Server (`pipeline/tts_server.py`)

A local FastAPI server (port 8000) for generating audio for user-logged phrases. When a user submits the Log Phrase form, the frontend POSTs to this server with the phrase ID and Chinese text. The server:
1. Generates an MP3 via edge-tts
2. Uploads it to Supabase Storage as `learned-{id}.mp3`
3. Updates the `audio_path` column in `learned_phrases`

It requires the `SUPABASE_SERVICE_ROLE_KEY` env var (not the anon key) to write to Storage. CORS is configured for `localhost:5173` and `localhost:5174`.

If the server is not running when a phrase is logged, the phrase still saves to the database — audio just falls back to the browser's Web Speech API.

---

## Key Files

| File | Purpose |
|------|---------|
| `src/App.jsx` | Root component — fetches both tables, merges data, handles view routing |
| `src/components/Flashcard.jsx` | Flip card UI — Supabase audio playback + Web Speech API fallback |
| `src/components/CategoryFilter.jsx` | Left sidebar — category list and filter logic |
| `src/components/ManualInput.jsx` | Log phrase form — blank-field confirmation bubble, category dropdown |
| `src/lib/supabase.js` | Supabase client — reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` |
| `src/App.css` | All component styles and layout |
| `src/index.css` | CSS custom properties (color palette, font stack) and base resets |
| `pipeline/generate_audio.py` | Batch audio pipeline for the 99 pre-built phrases |
| `pipeline/tts_server.py` | Live TTS FastAPI server for user-logged phrases |
| `pipeline/requirements.txt` | Python deps: edge-tts, supabase, fastapi, uvicorn, python-dotenv |
| `supabase_setup.sql` | Full SQL schema — already applied to production, keep for reference |
| `chinese_survival_phrases.csv` | Source CSV — 99 phrases, 4 columns |

---

## Environment

The `.env` file lives at the project root and is gitignored. It must contain:

```
VITE_SUPABASE_URL=https://eqfovlekxspxtbfqjydu.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are used by the React frontend (Vite exposes `VITE_` prefixed vars to the browser).
- `SUPABASE_SERVICE_ROLE_KEY` is used only by the Python TTS server — it never touches the frontend.

Find these keys in the Supabase dashboard under Project Settings > API.

**Python venv:** `pipeline/.venv/` (gitignored). If you need to recreate it:
```
python3 -m venv pipeline/.venv
pipeline/.venv/bin/pip install -r pipeline/requirements.txt
```

---

## UI Theme

- **Colors:** Chinese red (`#C9151E`), warm cream (`#FDF6EC`), gold (`#C9963A`) — all defined as CSS custom properties in `src/index.css`
- **Fonts:** Playfair Display (headings and card English text), Noto Serif SC (Chinese characters on card back), Inter (body and UI) — loaded via Google Fonts in `index.html`
- **Flashcard back:** Deep red gradient background with white Chinese text and Pinyin

---

## Git State

- Two commits on `main`
- Remote origin is set to `https://github.com/juno-choo/mando-meow.git`
- The GitHub repo does not exist yet — it needs to be created manually on GitHub before pushing

---

## Known Limitations and Future Work

**1. GitHub repo not created yet**
The remote is configured but the repo doesn't exist on GitHub. Create it at github.com/juno-choo/mando-meow (empty, no README), then push.

**2. No authentication**
The app has no auth. All `phrases` data is publicly readable. `learned_phrases` is publicly readable and insertable by anyone with the URL. This was a deliberate MVP decision for a personal-use app. If multi-user support becomes necessary, the path is: Supabase Auth + `user_id` UUID column on `learned_phrases` + scoped RLS policies that check `auth.uid()`.

**3. TTS server is local-only**
The TTS server runs on localhost and is not deployed anywhere. If the app is ever hosted (e.g. on Vercel), user-logged phrases will always fall back to Web Speech API for audio — there's no deployed backend to call. The fix would be a Supabase Edge Function or a small hosted API that wraps edge-tts.

**4. No delete or edit for learned_phrases**
Users can log phrases but cannot remove or edit them from the UI. There are no RLS UPDATE or DELETE policies on `learned_phrases`. Adding them would require also building UI controls.

**5. No shuffle or progress tracking**
Navigation is sequential prev/next only. Potential future features: shuffle mode, a "mastered" toggle, spaced repetition.

**6. Manual input UX behavior**
The Log Phrase form requires only the Chinese text field. If English, Pinyin, or Category are blank, a confirmation bubble appears listing which fields will be empty. If the user confirms, the phrase saves as-is. Category falls back to `My Phrases` at the DB level if left blank.

---

## CRUD Status Summary

| Operation | Table | Status |
|-----------|-------|--------|
| SELECT | `phrases` | Working (99 rows) |
| SELECT | `learned_phrases` | Working |
| INSERT | `learned_phrases` | Working |
| UPDATE | `learned_phrases` | No RLS policy — not supported |
| DELETE | `learned_phrases` | No RLS policy — not supported |
| Read | Supabase Storage `audio` | Working (public bucket) |
| Write | Supabase Storage `audio` | Working (service role key via TTS server) |
