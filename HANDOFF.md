# MandoMeow — Project Handoff

**Date:** 2026-02-24
**Status:** MVP complete, mobile-responsive, birthday gate auth added (uncommitted)

---

## How to Pick Up

1. **Add your `.env` file** — The `.env` file is gitignored. Recreate it at `/Users/juno/mando-meow/.env`:
   ```
   VITE_SUPABASE_URL=https://eqfovlekxspxtbfqjydu.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   SUPABASE_SERVICE_ROLE_KEY=<service role key>
   ```
   Find these in the Supabase dashboard under Project Settings > API.

2. **Run the app locally** — Open two terminals:
   - Terminal 1: `npm run dev` (Vite dev server on port 5173)
   - Terminal 2: `pipeline/.venv/bin/python pipeline/tts_server.py` (TTS server on port 8000)

3. **Verify it works** — Open `http://localhost:5173`, browse the 99 pre-built phrases, flip cards, confirm audio plays. Click "Log Phrase" — a birthday gate modal should appear. Enter April 17, 1997 to unlock phrase logging.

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
**GitHub:** `https://github.com/juno-choo/mando-meow` (live, on `main`)

---

## What Was Built

### Frontend (Vite + React)

A full flashcard app with three main views:

- **Flashcard view** — Cards show English text on the front. Tapping flips the card to reveal Chinese characters, Pinyin, and auto-plays audio from Supabase Storage. If no audio file exists, it falls back to the browser's Web Speech API using the `zh-CN` voice. Prev/next navigation moves through filtered cards.

- **Category filter** — On desktop: a vertical left-panel nav. On mobile (≤768px): a horizontal scrolling pill strip above the card. Lists all categories from both tables alphabetically. Clicking a category filters the flashcard deck. User-logged phrases without a category appear under `My Phrases`.

- **Log Phrase view** — Gated behind birthday verification (see below). A form where users can add new phrases. Fields: Chinese (required), English (optional), Pinyin (optional), Category dropdown (optional, defaults to `My Phrases`). If optional fields are left blank, a confirmation bubble prompts the user before saving. On save, the phrase is inserted into `learned_phrases` and a request is sent to the local TTS server to generate audio.

Both database tables are fetched on load and merged into a single flashcard deck in `src/App.jsx`.

### Birthday Gate (New — Uncommitted)

A client-side identity verification gate that prevents anonymous users from logging phrases. This is a lightweight "security by obscurity" measure — not real auth, but enough to stop casual drive-by writes.

**How it works:**
- Clicking "Log Phrase" while unauthenticated shows a cute modal popup (`src/components/BirthdayGate.jsx`) with three scroll-wheel date pickers (month, day, year)
- Pickers default to today's date so the correct answer isn't pre-filled
- The correct birthday is hardcoded: **April 17, 1997** (`BirthdayGate.jsx:65`)
- Correct entry → `authenticated` state set in `App.jsx:28`, user goes to the log form. Auth persists for the session (resets on page refresh)
- Wrong entry → modal shakes with a playful error message; user can retry or dismiss
- Dismissing (backdrop click or "Just browsing~" button) returns to flashcard view with no log access

**Key implementation details:**
- `ScrollPicker` is an internal component in `BirthdayGate.jsx:13-53` — uses scroll-snap CSS + a debounced scroll handler (80ms) to detect which item the user scrolled to
- Each picker has spacer divs (2× item height) at top/bottom so the first and last items can align with the center highlight
- Auth state lives in `App.jsx` as `useState(false)` — no persistence across page loads (intentional)
- Styles are in `src/App.css` (search for "Birthday Gate") — includes overlay blur, pop-in animation, shake animation for wrong answers, and mobile breakpoint at 480px

**Files changed:**
- `src/components/BirthdayGate.jsx` — **new file**, the gate modal + scroll pickers
- `src/App.jsx:6` — import BirthdayGate
- `src/App.jsx:28-29` — `authenticated` and `showGate` state
- `src/App.jsx:86-97` — "Log Phrase" button conditionally shows gate or navigates
- `src/App.jsx:130-132` — log view only renders when authenticated
- `src/App.jsx:136-144` — BirthdayGate modal rendered conditionally
- `src/App.css:485-640` — all birthday gate styles (overlay, modal, scroll pickers, animations)

### Mobile Responsiveness

All changes are in `src/App.css`:

- Layout breakpoint raised from `540px` to `768px` — phones and small tablets now get the stacked layout
- Category sidebar converts to a horizontal scrolling pill strip on ≤768px
- Header stacks vertically on ≤480px to prevent title/nav button collision
- Minimum touch target of `44px` on nav and category buttons
- Root padding reduced on small screens; log form stretches to full width

### Database (Supabase Postgres)

Two tables, both in production:

**`phrases`** — 99 pre-built phrases loaded by the content pipeline.
- Columns: `id`, `english`, `chinese`, `pinyin`, `category`, `audio_path`, `created_at`
- RLS: public SELECT only (read-only)

**`learned_phrases`** — User-logged phrases.
- Columns: `id`, `chinese`, `english`, `pinyin`, `category`, `audio_path`, `learned_at`, `notes`
- RLS: public SELECT + INSERT (no UPDATE or DELETE)
- `category` defaults to `'My Phrases'` at the database level

The full schema is in `supabase_setup.sql`. It was already applied — do not re-run it without dropping tables first.

### Storage (Supabase Storage)

Bucket name: `audio` (public bucket)

- Pipeline phrases: stored as slugified English, e.g. `hello.mp3`, `thank-you.mp3`
- User-logged phrases: stored as `learned-{id}.mp3` where `id` is the UUID from `learned_phrases`

All 99 pipeline audio files are already uploaded. The bucket is public; `audio_path` values in the DB are direct public URLs.

### Content Pipeline (`pipeline/generate_audio.py`)

A one-time batch script. Already run successfully — all 99 phrases have audio. Only re-run if rebuilding pipeline phrases from scratch. It reads `chinese_survival_phrases.csv`, generates MP3s via edge-tts (`zh-CN-XiaoxiaoNeural`), uploads to Supabase Storage, and upserts into `phrases`.

### TTS Server (`pipeline/tts_server.py`)

A local FastAPI server (port 8000) for generating audio for user-logged phrases. When the Log Phrase form is submitted, the frontend POSTs `{ id, chinese }` to this server. It generates an MP3, uploads it as `learned-{id}.mp3`, and updates `audio_path` in `learned_phrases`. Requires `SUPABASE_SERVICE_ROLE_KEY`. CORS is configured for `localhost:5173` and `localhost:5174`.

If not running when a phrase is logged, the phrase still saves — audio falls back to Web Speech API.

---

## Key Files

| File | Purpose |
|------|---------|
| `src/App.jsx` | Root component — fetches both tables, merges data, handles view routing, auth state |
| `src/components/Flashcard.jsx` | Flip card UI — Supabase audio playback + Web Speech API fallback |
| `src/components/CategoryFilter.jsx` | Category filter — vertical sidebar on desktop, horizontal scroll strip on mobile |
| `src/components/ManualInput.jsx` | Log phrase form — blank-field confirmation bubble, category dropdown |
| `src/components/BirthdayGate.jsx` | Birthday verification modal — scroll pickers, shake animation on wrong answer |
| `src/lib/supabase.js` | Supabase client — reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` |
| `src/App.css` | All component styles, layout, responsive breakpoints, birthday gate styles |
| `src/index.css` | CSS custom properties (color palette, font stack) and base resets |
| `pipeline/generate_audio.py` | Batch audio pipeline for the 99 pre-built phrases |
| `pipeline/tts_server.py` | Live TTS FastAPI server for user-logged phrases |
| `pipeline/requirements.txt` | Python deps: edge-tts, supabase, fastapi, uvicorn, python-dotenv |
| `supabase_setup.sql` | Full SQL schema — already applied to production, keep for reference |
| `chinese_survival_phrases.csv` | Source CSV — 99 phrases, 4 columns |
| `CLAUDE.md` | Guidance for Claude Code — commands, env, architecture notes |

---

## Environment

The `.env` file at the project root is gitignored. It must contain:

```
VITE_SUPABASE_URL=https://eqfovlekxspxtbfqjydu.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

- `VITE_` vars are exposed to the browser by Vite.
- `SUPABASE_SERVICE_ROLE_KEY` is used only by the Python TTS server — it must never reach the frontend.

**Python venv:** `pipeline/.venv/` (gitignored). To recreate:
```
python3 -m venv pipeline/.venv
pipeline/.venv/bin/pip install -r pipeline/requirements.txt
```

---

## UI Theme

- **Colors:** Chinese red (`#C9151E`), warm cream (`#FDF6EC`), gold (`#C9963A`) — CSS custom properties in `src/index.css`
- **Fonts:** Playfair Display (headings, card English), Noto Serif SC (Chinese characters), Inter (body/UI) — loaded via Google Fonts in `index.html`
- **Flashcard back:** Deep red gradient background with white Chinese text and Pinyin
- **Birthday gate:** White modal with pop-in animation, cream-colored scroll pickers with red highlight band, shake animation on wrong answer

---

## Git State

- Four commits on `main`, pushed to `https://github.com/juno-choo/mando-meow`
- Latest commit: `98922c8` — mobile responsiveness + CLAUDE.md
- **Uncommitted changes:** Birthday gate feature (new `BirthdayGate.jsx`, modified `App.jsx` and `App.css`, updated `HANDOFF.md`)

---

## Known Limitations and Future Work

**1. Birthday gate is client-side only**
The birthday check is a UX gate, not real security. The correct date is hardcoded in the JS bundle. The Supabase `learned_phrases` table still has public INSERT RLS — anyone with the anon key can write directly via the API. For real multi-user auth: Supabase Auth + `user_id` column + `auth.uid()` RLS policies.

**2. TTS server is local-only**
Not deployed. If the app is hosted (e.g. Vercel), user-logged phrases will always fall back to Web Speech API. Fix: Supabase Edge Function or small hosted API wrapping edge-tts.

**3. No delete or edit for learned_phrases**
Users can log phrases but cannot remove or edit them. No UPDATE/DELETE RLS policies on `learned_phrases`. Would require both RLS policy changes and new UI controls.

**4. No shuffle or progress tracking**
Navigation is sequential prev/next only. Potential future features: shuffle mode, "mastered" toggle, spaced repetition.

**5. Manual input UX**
The Log Phrase form requires only the Chinese text field. If English, Pinyin, or Category are blank, a confirmation bubble appears before saving. Category falls back to `My Phrases` at the DB level.

---

## CRUD Status Summary

| Operation | Table | Status |
|-----------|-------|--------|
| SELECT | `phrases` | Working (99 rows) |
| SELECT | `learned_phrases` | Working |
| INSERT | `learned_phrases` | Working (gated by birthday check in UI) |
| UPDATE | `learned_phrases` | No RLS policy — not supported |
| DELETE | `learned_phrases` | No RLS policy — not supported |
| Read | Supabase Storage `audio` | Working (public bucket) |
| Write | Supabase Storage `audio` | Working (service role key via TTS server) |
