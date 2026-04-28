# Sign Language Translator (SignSpeak) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a Next.js web app where the webcam captures a person signing, Gemini's vision API translates the gesture to text, and the browser speaks it aloud — runnable locally for a school-project demo.

**Architecture:** Single-page Next.js app, no backend. Webcam frames are captured client-side with a hidden `<canvas>`, sent directly from the browser to Gemini's `generateContent` endpoint with a user-supplied API key from `localStorage`, and the resulting text is rendered and spoken via the Web Speech API.

**Tech Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Gemini 2.0 Flash via REST, Web Speech API, `getUserMedia`.

**Source spec:** `docs/superpowers/specs/2026-04-28-sign-language-translator-design.md`

**Note on testing:** The spec explicitly defers automated testing in favor of speed for a school-project demo. Each task ends with a *manual* verification step (load the page, click the thing, observe the outcome) rather than `pytest`/`vitest` runs. Commits happen at logical checkpoints rather than after every step.

---

## Task 1: Scaffold the Next.js project

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `postcss.config.mjs`, `.gitignore`, plus other create-next-app defaults
- Create: `.env.local.example`

- [ ] **Step 1: Run `create-next-app` into the current directory**

Run from `/Users/mohamedibrahim/Desktop/FaceMatch`:

```bash
npx --yes create-next-app@latest . --ts --tailwind --app --eslint --src-dir=false --import-alias="@/*" --use-npm --no-turbopack --yes
```

Expected: a fresh Next.js scaffold appears in the current directory.

If `create-next-app` complains about a non-empty directory because of the `docs/` folder, run:

```bash
npx --yes create-next-app@latest signspeak-tmp --ts --tailwind --app --eslint --src-dir=false --import-alias="@/*" --use-npm --no-turbopack --yes
rsync -a signspeak-tmp/ ./
rm -rf signspeak-tmp
```

- [ ] **Step 2: Initialize git and make the initial commit**

```bash
git init
git add -A
git commit -m "chore: scaffold Next.js + Tailwind project"
```

Expected: `git log` shows one commit.

- [ ] **Step 3: Start the dev server in the background**

```bash
npm run dev
```

Run this in the background so it stays up across tasks. Open `http://localhost:3000` in a browser. Expected: default Next.js welcome page renders without errors.

- [ ] **Step 4: Replace `app/page.tsx` with a placeholder we'll fill in later**

Replace the entire contents of `app/page.tsx` with:

```tsx
export default function Home() {
  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center">
      <p className="text-zinc-500">SignSpeak — wiring in progress…</p>
    </main>
  );
}
```

- [ ] **Step 5: Verify the placeholder loads**

Refresh `http://localhost:3000`. Expected: black page with the placeholder text. No console errors.

- [ ] **Step 6: Commit**

```bash
git add app/page.tsx
git commit -m "chore: replace default page with placeholder"
```

---

## Task 2: Add project directories and the storage helper

**Files:**
- Create: `lib/storage.ts`
- Create: `lib/` and `components/` directories

- [ ] **Step 1: Create the directories**

```bash
mkdir -p lib components
```

- [ ] **Step 2: Create `lib/storage.ts` with this exact content**

```ts
const KEYS = {
  apiKey: 'signspeak.apiKey',
  voice: 'signspeak.voice',
  rate: 'signspeak.rate',
  model: 'signspeak.model',
} as const;

function get(key: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(key);
}

function set(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, value);
}

export const storage = {
  getApiKey: () => get(KEYS.apiKey) ?? '',
  setApiKey: (v: string) => set(KEYS.apiKey, v),
  getVoice: () => get(KEYS.voice) ?? '',
  setVoice: (v: string) => set(KEYS.voice, v),
  getRate: () => {
    const raw = get(KEYS.rate);
    const n = raw ? parseFloat(raw) : NaN;
    return Number.isFinite(n) ? n : 1;
  },
  setRate: (v: number) => set(KEYS.rate, String(v)),
  getModel: () => get(KEYS.model) ?? 'gemini-2.0-flash',
  setModel: (v: string) => set(KEYS.model, v),
};
```

- [ ] **Step 3: Verify it compiles**

The dev server should still be running. Save the file and watch the dev-server output. Expected: no TypeScript errors. (Nothing imports it yet, so no runtime change is visible.)

- [ ] **Step 4: Commit**

```bash
git add lib/storage.ts
git commit -m "feat: add localStorage helper for app settings"
```

---

## Task 3: Add the Web Speech API wrapper

**Files:**
- Create: `lib/speech.ts`

- [ ] **Step 1: Create `lib/speech.ts` with this exact content**

```ts
export function isSpeechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechAvailable()) return [];
  return window.speechSynthesis.getVoices();
}

export function onVoicesChanged(callback: () => void): () => void {
  if (!isSpeechAvailable()) return () => {};
  const handler = () => callback();
  window.speechSynthesis.addEventListener('voiceschanged', handler);
  return () =>
    window.speechSynthesis.removeEventListener('voiceschanged', handler);
}

export function speak(text: string, voiceName = '', rate = 1): void {
  if (!isSpeechAvailable()) return;
  if (!text.trim()) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = rate;
  if (voiceName) {
    const voice = getVoices().find((v) => v.name === voiceName);
    if (voice) utter.voice = voice;
  }
  window.speechSynthesis.speak(utter);
}
```

- [ ] **Step 2: Smoke-test in the browser console**

In the browser at `http://localhost:3000`, open DevTools → Console and run:

```js
window.speechSynthesis.speak(new SpeechSynthesisUtterance('hello brother'));
```

Expected: you hear "hello brother". (This validates the browser-level API; we'll wire the wrapper in later tasks.)

- [ ] **Step 3: Commit**

```bash
git add lib/speech.ts
git commit -m "feat: add Web Speech API wrapper"
```

---

## Task 4: Add the frame-capture helper

**Files:**
- Create: `lib/capture.ts`

- [ ] **Step 1: Create `lib/capture.ts` with this exact content**

```ts
export async function captureFrames(
  videoEl: HTMLVideoElement,
  count = 4,
  intervalMs = 500,
): Promise<string[]> {
  if (!videoEl.videoWidth || !videoEl.videoHeight) {
    throw new Error('Video element has no dimensions yet');
  }
  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const frames: string[] = [];
  for (let i = 0; i < count; i++) {
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
    const base64 = dataUrl.split(',')[1] ?? '';
    if (base64) frames.push(base64);
    if (i < count - 1) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }
  return frames;
}
```

- [ ] **Step 2: Verify it compiles**

Save the file, watch dev-server output. Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add lib/capture.ts
git commit -m "feat: add webcam frame-capture helper"
```

---

## Task 5: Add the Gemini API client

**Files:**
- Create: `lib/gemini.ts`

- [ ] **Step 1: Create `lib/gemini.ts` with this exact content**

```ts
const PROMPT = `You are a sign language interpreter. The following frames are sequential snapshots from a webcam, captured over about 2 seconds, of a person making a sign-language gesture. Identify the most likely sign or short phrase being communicated. Reply with ONLY the translated word or short phrase in plain English — no explanation, no quotation marks, no preamble. If you genuinely cannot tell, reply with a single question mark.`;

export class GeminiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'GeminiError';
    this.status = status;
  }
}

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
};

export async function translateSign(
  frames: string[],
  apiKey: string,
  model = 'gemini-2.0-flash',
): Promise<string> {
  if (!apiKey) throw new GeminiError('No API key set');
  if (frames.length === 0) throw new GeminiError('No frames to send');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts: Array<Record<string, unknown>> = [{ text: PROMPT }];
  for (const frame of frames) {
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: frame } });
  }

  const body = {
    contents: [{ parts }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 30 },
  };

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new GeminiError("Can't reach Gemini — check your internet");
  }

  if (res.status === 401 || res.status === 403) {
    throw new GeminiError(
      'API key looks invalid — check it in settings',
      res.status,
    );
  }
  if (res.status === 429) {
    throw new GeminiError(
      "Slow down a bit — Gemini's free tier hit a limit",
      res.status,
    );
  }
  if (!res.ok) {
    throw new GeminiError(`Gemini error (${res.status})`, res.status);
  }

  const json = (await res.json()) as GeminiResponse;
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  return text;
}
```

- [ ] **Step 2: Verify it compiles**

Save and watch dev-server output. Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add lib/gemini.ts
git commit -m "feat: add Gemini vision API client for sign translation"
```

---

## Task 6: Build the webcam feed component

**Files:**
- Create: `components/WebcamFeed.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Create `components/WebcamFeed.tsx` with this exact content**

```tsx
'use client';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

export type WebcamFeedHandle = {
  getVideoElement: () => HTMLVideoElement | null;
};

type Props = {
  onError?: (msg: string) => void;
};

export const WebcamFeed = forwardRef<WebcamFeedHandle, Props>(
  function WebcamFeed({ onError }, ref) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [ready, setReady] = useState(false);

    useImperativeHandle(ref, () => ({
      getVideoElement: () => videoRef.current,
    }));

    useEffect(() => {
      let cancelled = false;
      let stream: MediaStream | null = null;

      async function start() {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
            setReady(true);
          }
        } catch {
          const msg = 'Allow camera access to use SignSpeak';
          setError(msg);
          onError?.(msg);
        }
      }
      start();

      return () => {
        cancelled = true;
        if (stream) stream.getTracks().forEach((t) => t.stop());
      };
    }, [onError]);

    return (
      <div className="relative w-full max-w-2xl aspect-video bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800">
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-300 p-6 text-center">
            {error}
          </div>
        ) : (
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            muted
            playsInline
          />
        )}
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-500 text-sm">
            Starting camera…
          </div>
        )}
      </div>
    );
  },
);
```

- [ ] **Step 2: Wire the component into `app/page.tsx` for a quick visual check**

Replace `app/page.tsx` with:

```tsx
'use client';
import { useRef } from 'react';
import { WebcamFeed, type WebcamFeedHandle } from '@/components/WebcamFeed';

export default function Home() {
  const ref = useRef<WebcamFeedHandle>(null);
  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <WebcamFeed ref={ref} />
    </main>
  );
}
```

- [ ] **Step 3: Manual verification**

Refresh `http://localhost:3000`. Expected:
1. Browser prompts for camera permission.
2. Allow it. Live webcam feed fills the rounded container.
3. No console errors.

If the page loads but the camera doesn't activate, confirm you're on `http://localhost:3000` (not `127.0.0.1`) — Chrome's `getUserMedia` permissions are per-origin.

- [ ] **Step 4: Commit**

```bash
git add components/WebcamFeed.tsx app/page.tsx
git commit -m "feat: add live webcam feed component"
```

---

## Task 7: Build the settings panel

**Files:**
- Create: `components/SettingsPanel.tsx`

- [ ] **Step 1: Create `components/SettingsPanel.tsx` with this exact content**

```tsx
'use client';
import { useEffect, useState } from 'react';
import { storage } from '@/lib/storage';
import { getVoices, onVoicesChanged } from '@/lib/speech';

type Props = {
  open: boolean;
  onClose: () => void;
  onApiKeyChange: (key: string) => void;
  onVoiceChange: (name: string) => void;
  onRateChange: (rate: number) => void;
  onModelChange: (model: string) => void;
};

export function SettingsPanel({
  open,
  onClose,
  onApiKeyChange,
  onVoiceChange,
  onRateChange,
  onModelChange,
}: Props) {
  const [apiKey, setApiKey] = useState('');
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(1);
  const [model, setModel] = useState('gemini-2.0-flash');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    setApiKey(storage.getApiKey());
    setVoice(storage.getVoice());
    setRate(storage.getRate());
    setModel(storage.getModel());
    const update = () => setVoices(getVoices());
    update();
    return onVoicesChanged(update);
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 rounded-2xl border border-zinc-700 max-w-md w-full p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-semibold text-white">Settings</h2>

        <label className="block">
          <span className="text-sm text-zinc-400">Gemini API Key</span>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => {
              const v = e.target.value;
              setApiKey(v);
              storage.setApiKey(v);
              onApiKeyChange(v);
            }}
            placeholder="paste your key from aistudio.google.com"
            className="mt-1 w-full px-3 py-2 bg-zinc-800 text-white rounded-lg border border-zinc-700 focus:border-emerald-500 outline-none"
          />
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-emerald-400 hover:underline"
          >
            Get a free key →
          </a>
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">Voice</span>
          <select
            value={voice}
            onChange={(e) => {
              const v = e.target.value;
              setVoice(v);
              storage.setVoice(v);
              onVoiceChange(v);
            }}
            className="mt-1 w-full px-3 py-2 bg-zinc-800 text-white rounded-lg border border-zinc-700 outline-none"
          >
            <option value="">Default</option>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">
            Speaking rate: {rate.toFixed(1)}x
          </span>
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.1}
            value={rate}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setRate(v);
              storage.setRate(v);
              onRateChange(v);
            }}
            className="mt-1 w-full accent-emerald-500"
          />
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">Model</span>
          <select
            value={model}
            onChange={(e) => {
              const v = e.target.value;
              setModel(v);
              storage.setModel(v);
              onModelChange(v);
            }}
            className="mt-1 w-full px-3 py-2 bg-zinc-800 text-white rounded-lg border border-zinc-700 outline-none"
          >
            <option value="gemini-2.0-flash">gemini-2.0-flash (default)</option>
            <option value="gemini-2.5-flash">gemini-2.5-flash</option>
            <option value="gemini-1.5-flash">gemini-1.5-flash</option>
          </select>
        </label>

        <button
          onClick={onClose}
          className="w-full px-4 py-2 bg-emerald-500 text-black rounded-lg font-semibold hover:bg-emerald-400"
        >
          Done
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Save, watch dev-server output. Expected: no TypeScript errors. (We'll see the panel after wiring it in Task 11.)

- [ ] **Step 3: Commit**

```bash
git add components/SettingsPanel.tsx
git commit -m "feat: add settings panel for API key, voice, rate, model"
```

---

## Task 8: Build the translate button

**Files:**
- Create: `components/TranslateButton.tsx`

- [ ] **Step 1: Create `components/TranslateButton.tsx` with this exact content**

```tsx
'use client';
import { useEffect } from 'react';

type Props = {
  onTrigger: () => void;
  disabled: boolean;
  busy: boolean;
};

export function TranslateButton({ onTrigger, disabled, busy }: Props) {
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.code !== 'Space' || e.repeat) return;
      if (disabled || busy) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      onTrigger();
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onTrigger, disabled, busy]);

  return (
    <button
      onClick={onTrigger}
      disabled={disabled || busy}
      className="px-10 py-5 rounded-full text-xl font-semibold bg-emerald-500 text-black hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 transition-colors shadow-lg"
    >
      {busy ? 'Translating…' : 'Translate Sign  (Space)'}
    </button>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Save, watch dev-server output. Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add components/TranslateButton.tsx
git commit -m "feat: add translate button with spacebar shortcut"
```

---

## Task 9: Build the translation display

**Files:**
- Create: `components/TranslationDisplay.tsx`

- [ ] **Step 1: Create `components/TranslationDisplay.tsx` with this exact content**

```tsx
'use client';

type Props = {
  text: string | null;
  busy: boolean;
  onReplay: () => void;
};

export function TranslationDisplay({ text, busy, onReplay }: Props) {
  if (busy) {
    return (
      <div className="text-3xl text-zinc-500 font-light italic">
        Translating…
      </div>
    );
  }
  if (!text) {
    return (
      <div className="text-2xl text-zinc-600 font-light">
        Press the button and sign something
      </div>
    );
  }
  if (text.trim() === '?') {
    return <div className="text-3xl text-zinc-400">🤔 not sure</div>;
  }
  return (
    <button
      onClick={onReplay}
      className="text-5xl font-bold text-white hover:text-emerald-300 transition-colors text-center px-4"
    >
      {text}
    </button>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Save, watch dev-server output. Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add components/TranslationDisplay.tsx
git commit -m "feat: add translation display component"
```

---

## Task 10: Build the history list

**Files:**
- Create: `components/HistoryList.tsx`

- [ ] **Step 1: Create `components/HistoryList.tsx` with this exact content**

```tsx
'use client';

type Props = {
  items: string[];
  onReplay: (text: string) => void;
};

export function HistoryList({ items, onReplay }: Props) {
  if (items.length === 0) {
    return (
      <div className="text-zinc-600 text-sm italic">No translations yet</div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={`${i}-${item}`}>
          <button
            onClick={() => onReplay(item)}
            className="w-full text-left px-3 py-2 rounded-lg text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            {item}
          </button>
        </li>
      ))}
    </ul>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Save, watch dev-server output. Expected: no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add components/HistoryList.tsx
git commit -m "feat: add recent-translations history list"
```

---

## Task 11: Wire everything together in `app/page.tsx`

**Files:**
- Modify: `app/page.tsx` (full replacement)
- Modify: `app/layout.tsx`

- [ ] **Step 1: Replace `app/layout.tsx` entirely with**

```tsx
import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SignSpeak',
  description: 'AI sign-language translator',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Replace `app/page.tsx` entirely with**

```tsx
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WebcamFeed, type WebcamFeedHandle } from '@/components/WebcamFeed';
import { TranslateButton } from '@/components/TranslateButton';
import { TranslationDisplay } from '@/components/TranslationDisplay';
import { HistoryList } from '@/components/HistoryList';
import { SettingsPanel } from '@/components/SettingsPanel';
import { captureFrames } from '@/lib/capture';
import { translateSign, GeminiError } from '@/lib/gemini';
import { speak, isSpeechAvailable } from '@/lib/speech';
import { storage } from '@/lib/storage';

export default function Home() {
  const webcamRef = useRef<WebcamFeedHandle>(null);
  const [apiKey, setApiKey] = useState('');
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(1);
  const [model, setModel] = useState('gemini-2.0-flash');
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    const k = storage.getApiKey();
    setApiKey(k);
    setVoice(storage.getVoice());
    setRate(storage.getRate());
    setModel(storage.getModel());
    if (!k) setSettingsOpen(true);
  }, []);

  const showError = useCallback((msg: string) => {
    setError(msg);
    window.setTimeout(() => setError(null), 4000);
  }, []);

  const replay = useCallback(
    (t: string) => {
      if (!t || t.trim() === '?') return;
      if (isSpeechAvailable()) speak(t, voice, rate);
    },
    [voice, rate],
  );

  const translate = useCallback(async () => {
    if (inFlight.current) return;
    const video = webcamRef.current?.getVideoElement();
    if (!video || video.readyState < 2) {
      showError('Camera not ready yet');
      return;
    }
    if (!apiKey) {
      setSettingsOpen(true);
      showError('Add your Gemini API key in settings');
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const frames = await captureFrames(video, 4, 500);
      const result = await translateSign(frames, apiKey, model);
      const trimmed = result.trim();
      setText(trimmed || null);
      if (trimmed && trimmed !== '?') {
        if (isSpeechAvailable()) speak(trimmed, voice, rate);
        setHistory((h) => [trimmed, ...h].slice(0, 10));
      }
    } catch (e) {
      const msg =
        e instanceof GeminiError ? e.message : 'Something went wrong';
      showError(msg);
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }, [apiKey, model, rate, voice, showError]);

  useEffect(() => {
    if (!autoMode) return;
    const id = window.setInterval(() => {
      if (!inFlight.current) translate();
    }, 3000);
    return () => window.clearInterval(id);
  }, [autoMode, translate]);

  return (
    <main className="min-h-screen bg-black text-white p-4 md:p-8">
      <header className="flex items-center justify-between max-w-7xl mx-auto mb-6">
        <h1 className="text-2xl font-bold tracking-tight">SignSpeak</h1>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-zinc-300 select-none">
            <input
              type="checkbox"
              checked={autoMode}
              onChange={(e) => setAutoMode(e.target.checked)}
              className="accent-emerald-500"
            />
            Auto-translate
          </label>
          <button
            onClick={() => setSettingsOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-sm"
          >
            ⚙ Settings
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto grid md:grid-cols-[1fr_280px] gap-6">
        <div className="flex flex-col items-center gap-6">
          <WebcamFeed ref={webcamRef} onError={showError} />
          <TranslateButton
            onTrigger={translate}
            disabled={!apiKey}
            busy={busy}
          />
          <div className="min-h-[80px] flex items-center justify-center text-center">
            <TranslationDisplay
              text={text}
              busy={busy}
              onReplay={() => text && replay(text)}
            />
          </div>
        </div>
        <aside className="bg-zinc-950 border border-zinc-900 rounded-2xl p-4 h-fit">
          <h2 className="text-sm font-semibold uppercase text-zinc-500 mb-3 tracking-wider">
            Recent
          </h2>
          <HistoryList items={history} onReplay={replay} />
        </aside>
      </div>

      {error && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg">
          {error}
        </div>
      )}

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onApiKeyChange={setApiKey}
        onVoiceChange={setVoice}
        onRateChange={setRate}
        onModelChange={setModel}
      />
    </main>
  );
}
```

- [ ] **Step 3: Manual verification — fresh-load flow**

Open the browser DevTools → Application → Local Storage → `http://localhost:3000` and clear all entries. Refresh the page. Expected:
1. Black page with "SignSpeak" header.
2. Webcam permission prompt; allow it. Live feed appears.
3. Settings panel auto-opens because no API key is stored.
4. Toast: "Add your Gemini API key in settings".
5. Translate button is greyed out until a key is pasted.

- [ ] **Step 4: Manual verification — happy path**

Paste a real Gemini API key from `https://aistudio.google.com/apikey` into the settings panel and press Done. Expected:
1. Translate button becomes active.
2. Hold up your hand and wave; press the button.
3. Button shows "Translating…" for 1–4 seconds.
4. A word appears in large white text (e.g., "wave" / "hello" / "hi").
5. The browser speaks the word.
6. The word appears at the top of the "Recent" list.
7. Pressing the spacebar (with focus not on an input) triggers another translation.
8. Clicking the displayed word or any history item replays the speech.

- [ ] **Step 5: Manual verification — auto mode**

Toggle "Auto-translate" on. Expected: the app captures and speaks roughly every 3 seconds. Toggle off; expected: stops cleanly after the in-flight request finishes.

- [ ] **Step 6: Manual verification — error paths**

   a. Open settings, replace the key with `bad-key-1234`, click Done, press Translate. Expected: red toast "API key looks invalid — check it in settings". Restore the real key.
   
   b. Disable wifi briefly, press Translate. Expected: red toast "Can't reach Gemini — check your internet". Re-enable wifi.
   
   c. In a fresh incognito window, deny camera permission. Expected: friendly "Allow camera access to use SignSpeak" message in the camera frame.

- [ ] **Step 7: Commit**

```bash
git add app/page.tsx app/layout.tsx
git commit -m "feat: wire webcam, capture, translation, speech, history, settings"
```

---

## Task 12: Polish — favicon, README, environment hint

**Files:**
- Create: `README.md`
- Create: `.env.local.example` (note: actually unused at runtime, kept as a hint)

- [ ] **Step 1: Create `README.md` with this exact content**

```markdown
# SignSpeak

AI sign-language translator built for a school project. Runs entirely in the browser; no backend.

## How it works

1. Webcam captures a short clip when you press the button (or hold spacebar).
2. Frames are sent to Google Gemini's vision API with an interpreter-style prompt.
3. The translation appears on screen and is spoken aloud via the browser's speech synthesis.

## Setup

1. `npm install`
2. `npm run dev`
3. Open http://localhost:3000
4. Get a free Gemini API key at https://aistudio.google.com/apikey
5. Paste it into the settings panel that appears on first load.

## Tips for the demo

- Stand with even lighting and a plain background.
- Hold each sign for the full ~2 seconds while pressing the button.
- Try: wave, thumbs up, peace sign, OK sign, "I love you" hand.
- If it's "🤔 not sure", try again with the sign held more clearly.
- Toggle "Auto-translate" for the magic effect (uses more API quota).

## Stack

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS v4
- Google Gemini 2.0 Flash (vision)
- Web Speech API (text-to-speech)
- `getUserMedia` for the webcam

No backend, no database, no deployment required for the demo.
```

- [ ] **Step 2: Manual check that it renders**

```bash
cat README.md | head -5
```

Expected: shows the title and intro lines.

- [ ] **Step 3: Final demo dry-run (full checklist from the spec)**

Walk through the spec's "Testing & Demo Readiness" list:
1. Fresh load (cleared localStorage) → settings panel opens.
2. Paste valid key → webcam permission prompt → live feed.
3. Press button while waving → word appears + spoken.
4. Hold spacebar → same.
5. Toggle auto-mode on → translations every ~3 seconds.
6. Toggle auto-mode off → stops cleanly.
7. Settings → change voice → next translation uses new voice.
8. Paste invalid key → friendly error toast.
9. Deny webcam permission (incognito) → friendly error.
10. Refresh → settings persist, history clears.

Tick off each one.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: add README with setup and demo tips"
```

- [ ] **Step 5: Show the brother**

Take a video on a phone of the demo working so the school can see it even if their machine has no webcam access. Done.

---

## Self-Review Notes

- **Spec coverage:** every feature in the spec maps to a task — webcam (Task 6), capture (Task 4), Gemini call (Task 5), translation display (Task 9), TTS (Task 3 + wiring in Task 11), history (Task 10), settings panel with key/voice/rate/model (Task 7), auto-mode (Task 11), error handling (Task 11 step 6), API key auto-prompt (Task 11 step 3), demo checklist (Task 12 step 3).
- **No placeholders:** every step shows complete, copy-pasteable code or commands.
- **Type consistency:** `WebcamFeedHandle.getVideoElement`, `translateSign(frames, apiKey, model)`, `speak(text, voiceName, rate)`, `storage.getApiKey()` etc. are referenced identically across tasks.
- **Testing tradeoff:** automated tests are deliberately omitted per the spec; manual verification steps cover the same surface area for a school-project demo.
