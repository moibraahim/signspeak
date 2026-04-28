# SignSpeak

AI sign-language translator built for a school project. Runs entirely in the browser; no backend.

## How it works

1. Webcam captures a short clip when you press the button (or hold spacebar).
2. Frames are sent to Google Gemini's vision API with an interpreter-style prompt.
3. The translation appears on screen and is spoken aloud via the browser's speech synthesis.

## Setup

1. `npm install`
2. `npm run dev`
3. Open http://localhost:3000 (or whichever port Next.js prints — sometimes 3001 if 3000 is taken).
4. Get a free Gemini API key at https://aistudio.google.com/apikey
5. Paste it into the settings panel that opens on first load.

## Tips for the demo

- Stand with even lighting and a plain background.
- Hold each sign for the full ~2 seconds while pressing the button.
- Try: wave, thumbs up, peace sign, OK sign, "I love you" hand.
- If it says "🤔 not sure", try again with the sign held more clearly.
- Toggle "Auto-translate" for the magic effect (uses more API quota).

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- Google Gemini 2.0 Flash (vision)
- Web Speech API (text-to-speech)
- `getUserMedia` for the webcam

No backend, no database, no deployment required for the demo.
