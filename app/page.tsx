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
