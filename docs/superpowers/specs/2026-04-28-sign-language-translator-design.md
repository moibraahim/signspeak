# Sign Language Translator — Design Spec

**Date:** 2026-04-28
**Project codename:** SignSpeak
**Audience:** School project demo (younger brother)
**Goal:** Working web app where signing is captured by webcam, translated to text via a vision LLM, and spoken aloud — within hours of work.

## Overview

A single-page Next.js web app that uses the user's webcam plus a vision LLM (Google Gemini) to recognize sign-language gestures in short video clips and speak the translation out loud using the browser's built-in Speech Synthesis API. No backend, no model training, no hosting required — the app runs entirely client-side and the user supplies their own free Gemini API key (stored in `localStorage`).

## Goals

- Brother can stand in front of his laptop, sign something, and the app says it out loud
- Demonstrably "uses AI" for a school project
- Runs locally with `npm run dev` — no deployment needed for the demo
- Zero recurring cost (Gemini free tier is sufficient for demo usage)
- Setup in under 5 minutes for a non-developer (paste API key → done)

## Non-Goals

- Production-quality ASL recognition (research-grade, out of reach)
- Continuous real-time fluent sentence translation
- Multi-language sign systems (BSL, JSL, etc.) — focus on whatever Gemini happens to recognize, primarily ASL-style gestures and common miming
- User authentication, accounts, persistence beyond `localStorage`
- Mobile-first responsive design (desktop demo is the primary target; mobile should be functional but not polished)
- Backend, database, deployment pipeline

## User Experience

### Primary flow

1. User opens the app at `http://localhost:3000`
2. First visit: a settings panel prompts for a Gemini API key with a link to aistudio.google.com (the brother creates a free key in ~30 seconds and pastes it in). Key is saved to `localStorage`.
3. App requests webcam permission. User grants it. Live webcam feed appears centered on the page.
4. Below the feed, a large primary button: **"Translate Sign"**. Spacebar also triggers it.
5. User makes a sign and presses the button (or holds spacebar for the duration of the sign).
6. App captures ~2 seconds of webcam frames (3–5 sampled frames), shows a "Translating..." indicator.
7. Frames are sent to Gemini with a short interpreter-style prompt.
8. Gemini's translation appears in large text below the feed. Browser speaks it aloud immediately via Web Speech API.
9. The translation is appended to a "Recent translations" list on the right side of the screen (most recent on top, max 10 retained, ephemeral — not persisted).

### Auto mode (toggle)

A toggle labeled "Auto-translate" near the button. When on, the app captures and sends a frame batch every 3 seconds automatically and speaks each translation. Useful for the most "magical" demo feel. Off by default to conserve free-tier quota.

### Settings

Small gear icon in the top corner opens settings:
- Gemini API key (masked input, stored in `localStorage`)
- Voice selection dropdown (lists `speechSynthesis.getVoices()`)
- Speaking rate slider (0.5x–1.5x)
- Model selector (default `gemini-2.0-flash`; option to use `gemini-2.5-flash` if available in the user's region)
- "Clear history" button

### Visual style

Dark theme by default — high contrast on the webcam feed, large text for the translation, clean and focused. A single large translated phrase is the visual hero of the page.

## Architecture

```
┌─────────────────────────────────────────────────┐
│              Next.js (App Router)                │
│                                                  │
│  app/page.tsx — single-page UI                  │
│  ├── components/WebcamFeed.tsx                  │
│  ├── components/TranslateButton.tsx             │
│  ├── components/TranslationDisplay.tsx          │
│  ├── components/HistoryList.tsx                 │
│  └── components/SettingsPanel.tsx               │
│                                                  │
│  lib/                                            │
│  ├── gemini.ts        — API call helpers        │
│  ├── capture.ts       — frame sampling          │
│  ├── speech.ts        — Web Speech wrapper      │
│  └── storage.ts       — localStorage helpers    │
└─────────────────────────────────────────────────┘
                       │
                       │ HTTPS (direct from browser)
                       ▼
       Google Generative Language API (Gemini)
```

**No Next.js API routes are used.** Calls go directly from the browser to Gemini using the user's own key. This keeps the architecture trivially simple, eliminates the need for a server-side environment variable, and is appropriate because the user owns the key and the threat model is "show this to a teacher" rather than "deploy publicly".

## Components

### `app/page.tsx` (~80 lines)
Top-level page composition. Holds React state for: API key presence, current translation, translation history, auto-mode flag, capturing state. Composes the layout: webcam feed (center-left), translation display (below feed), history list (right column), settings gear (top-right corner).

### `components/WebcamFeed.tsx` (~60 lines)
Wraps a `<video>` element. On mount, calls `navigator.mediaDevices.getUserMedia({ video: true })`, attaches the stream, exposes a `ref` so the capture logic can grab frames. Handles permission-denied state with a friendly error message.

### `components/TranslateButton.tsx` (~40 lines)
Big tappable button. Also wires up a global spacebar listener (`keydown`/`keyup`) for keyboard activation. Disabled while a translation is in flight.

### `components/TranslationDisplay.tsx` (~30 lines)
Large-text display of the most recent translation. Shows a "Translating…" placeholder while in flight. Re-triggers TTS if user clicks it (replay).

### `components/HistoryList.tsx` (~30 lines)
Renders the array of past translations. Each item is clickable to re-speak it.

### `components/SettingsPanel.tsx` (~80 lines)
Modal/drawer for settings. Reads/writes `localStorage` via `lib/storage.ts`.

### `lib/capture.ts` (~50 lines)
Function `captureFrames(videoEl: HTMLVideoElement, count: number, intervalMs: number): Promise<string[]>` that draws the video to a hidden canvas at intervals and returns base64-encoded JPEG frames.

### `lib/gemini.ts` (~70 lines)
Function `translateSign(frames: string[], apiKey: string, model: string): Promise<string>` that calls the Gemini `generateContent` endpoint with a multi-image payload and an interpreter-style system prompt. Parses the response and returns the translated phrase. Throws on API errors with friendly messages.

### `lib/speech.ts` (~30 lines)
Wraps `window.speechSynthesis.speak()` with the user-selected voice and rate. Function `speak(text: string, voice?: SpeechSynthesisVoice, rate?: number): void`. Also exposes `getVoices()` for the settings dropdown.

### `lib/storage.ts` (~30 lines)
Typed `localStorage` helpers for keys: `signspeak.apiKey`, `signspeak.voice`, `signspeak.rate`, `signspeak.model`. Each get/set pair handles the missing-key case.

## Data Flow

### Single translation cycle

1. **Trigger** — user presses button or releases spacebar.
2. **Capture** — `capture.ts` samples 4 frames at 500ms intervals from the live webcam, returning base64 JPEGs (~640x480, JPEG quality 0.7 to keep payload size reasonable).
3. **Request** — `gemini.ts` POSTs to `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}` with a body containing the 4 frames as `inline_data` parts plus a text prompt:

   > "You are a sign language interpreter. The following frames are sequential snapshots from a webcam, captured over about 2 seconds, of a person making a sign-language gesture. Identify the most likely sign or short phrase being communicated. Reply with ONLY the translated word or short phrase in plain English — no explanation, no quotation marks, no preamble. If you genuinely cannot tell, reply with a single question mark."

4. **Display** — text is rendered into `TranslationDisplay`.
5. **Speak** — `speech.ts` calls `speechSynthesis.speak()` immediately.
6. **Persist** — translation is prepended to the in-memory history array (capped at 10).

### Auto mode

Same cycle, fired by a `setInterval` of 3000ms while toggled on. Skipped if a previous request is still in flight (no overlapping calls).

## API Integration Details

- **Model:** Default `gemini-2.0-flash`. Settings allows swapping to `gemini-2.5-flash` for users whose region supports it.
- **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}`
- **Request body shape:**
  ```json
  {
    "contents": [{
      "parts": [
        { "text": "<the interpreter prompt above>" },
        { "inline_data": { "mime_type": "image/jpeg", "data": "<base64>" } },
        { "inline_data": { "mime_type": "image/jpeg", "data": "<base64>" } },
        { "inline_data": { "mime_type": "image/jpeg", "data": "<base64>" } },
        { "inline_data": { "mime_type": "image/jpeg", "data": "<base64>" } }
      ]
    }],
    "generationConfig": { "temperature": 0.2, "maxOutputTokens": 30 }
  }
  ```
- **Response parsing:** read `candidates[0].content.parts[0].text`, trim, treat literal `?` as "no confident guess" (display as "🤔 not sure" and skip TTS).
- **Free tier:** Gemini 2.0 Flash free tier is 15 RPM and 1M tokens/day at the time of writing — far more than needed for a school demo.

## Error Handling

| Failure | Behavior |
|---|---|
| No API key set | Settings panel auto-opens with a friendly explainer and a link to aistudio.google.com |
| Webcam permission denied | Page shows a clear message: "Allow camera access to use SignSpeak" with a retry button |
| Gemini returns 4xx (e.g. invalid key) | Toast: "API key looks invalid — check it in settings" |
| Gemini returns 429 (rate limit) | Toast: "Slow down a bit — Gemini's free tier hit a limit" |
| Network error / offline | Toast: "Can't reach Gemini — check your internet" |
| Gemini returns `?` or empty | Display "🤔 not sure", do not speak |
| Web Speech API unavailable (older browser) | Translation still displays; toast notes "voice unavailable in this browser" |

All errors are non-fatal — the app stays usable.

## Testing & Demo Readiness

This is a school project, so testing is manual rather than automated. Before declaring done, walk through this checklist on a real machine with a webcam:

1. Fresh load (cleared `localStorage`) → settings panel prompts for key
2. Paste valid key → webcam permission prompt → live feed appears
3. Press button while waving → "hello" or similar word appears and is spoken
4. Hold spacebar instead of clicking → same behavior
5. Toggle auto-mode on → translations appear roughly every 3 seconds
6. Toggle auto-mode off → stops cleanly mid-cycle
7. Open settings → change voice → next translation uses new voice
8. Paste an obviously-invalid key → friendly error toast
9. Deny webcam permission → friendly error message
10. Refresh the page → settings persist, history is cleared (expected)

No automated tests. (For a school project, the tests-vs-time tradeoff goes the other way.)

## Out of Scope / Stretch

If there's leftover time after the core works, in priority order:
- Visual feedback during capture (a "recording" pulse on the webcam frame for 2 seconds)
- A small "training tips" panel listing example signs Gemini handles well (wave, thumbs up, peace, OK, "I love you" hand)
- Translation-to-translation animation (fade in/out)
- Mobile-friendly layout
- Offline mode using a tiny pre-trained MediaPipe model as a fallback

Explicitly *not* doing: deployment, analytics, multi-user, accounts, persistence beyond `localStorage`, automated tests, CI.

## Open Questions

None. The user has approved the design at the conceptual level. Implementation plan to follow.
