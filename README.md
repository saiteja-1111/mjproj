# Samud AI — Multilingual AI Tutor for Indian Languages

Samud AI (`Edu-V4`) is a browser-based multilingual intelligent tutoring web application built with **React 19 + Vite** and **Node.js + Express 5**, supporting **Hindi, Tamil, Telugu, Marathi, Bengali, Gujarati, Kannada, Malayalam, and English** across nine school and undergraduate subjects.

## Implemented Features

- **Dual-Pane Phonetic Input:** Keeps Romanized input and converted Indic script visible and editable side-by-side (`/api/transliterate`).
- **Voice Input & Chunked Speech Output:** Uses Web Speech Recognition (`*-IN` locales), splits long replies into sentences before `SpeechSynthesis` playback, and alerts learners when an OS/browser voice for the chosen language is unavailable.
- **Two-Step Image OCR ("Snap & Learn"):** Extracts text and LaTeX equations from uploaded problem photos (`/api/extract-image`) so learners can verify and edit the recognized text before explanation.
- **Three Teaching Styles & Levels:** `Friendly`, `Socratic`, and `Strict` personas across `Beginner`, `Intermediate`, and `Advanced` levels with KaTeX math rendering and on-demand English translation.
- **Resilient Multi-Provider Fallback:** Automatically routes text requests from **Groq** (`openai/gpt-oss-120b`) to **Google Gemini** (`gemini-3.5-flash-lite` via `@google/genai`) on HTTP 429, 5xx, or timeouts, tracking per-provider cooldowns and request telemetry (`/api/metrics`, `/api/logs`).
- **Output Quality Guards:** Screens non-English replies with a Unicode script-share check ($r = n_s / N$) and validates MCQ quiz items individually with regeneration and a `Report` issue button (`/api/report`).
- **Revision & Study Tools:** Learning Paths, spaced-repetition Flashcards, Daily Challenges, weak-topic Study Plans with target dates, saved conversation history, bookmarks, XP/streaks, and Markdown note export.

## Setup

### 1. Backend
```bash
cd backend
npm install
copy .env.example .env
# Add GEMINI_API_KEY and GROQ_API_KEY_1..3 to backend/.env
npm start
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Automated Reliability & Language Check
```bash
cd backend
node evaluate.js
```
Generates `backend/eval_results.json` with simulated Groq fault recovery (`RR`), normal request success rate (`SR`), per-language latency, Unicode script-share (`r`), quiz schema validation, and image OCR latency.
