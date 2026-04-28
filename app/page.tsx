'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WebcamFeed, type WebcamFeedHandle } from '@/components/WebcamFeed';
import { TranslateButton } from '@/components/TranslateButton';
import { TranslationDisplay } from '@/components/TranslationDisplay';
import { HistoryList } from '@/components/HistoryList';
import { SettingsPanel } from '@/components/SettingsPanel';
import { UaeFlagBar } from '@/components/UaeFlagBar';
import { captureFrames } from '@/lib/capture';
import { translateSign, GeminiError } from '@/lib/gemini';
import { speak, isSpeechAvailable, getVoices, onVoicesChanged } from '@/lib/speech';
import { storage } from '@/lib/storage';

export default function Home() {
  const webcamRef = useRef<WebcamFeedHandle>(null);
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY ?? '';
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(1);
  const [model, setModel] = useState('gemini-2.5-flash');
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    setRate(storage.getRate());
    setModel(storage.getModel());

    const stored = storage.getVoice();
    if (stored) {
      setVoice(stored);
      return;
    }
    const pickArabic = () => {
      const arabic = getVoices().find((v) => v.lang.startsWith('ar'));
      if (arabic) setVoice(arabic.name);
    };
    pickArabic();
    return onVoicesChanged(pickArabic);
  }, []);

  const showError = useCallback((msg: string) => {
    setError(msg);
    window.setTimeout(() => setError(null), 4000);
  }, []);

  const replay = useCallback(
    (t: string) => {
      if (!t || t.trim() === '؟' || t.trim() === '?') return;
      if (isSpeechAvailable()) speak(t, voice, rate);
    },
    [voice, rate],
  );

  const translate = useCallback(async () => {
    if (inFlight.current) return;
    const video = webcamRef.current?.getVideoElement();
    if (!video || video.readyState < 2) {
      showError('الكاميرا غير جاهزة بعد');
      return;
    }
    if (!apiKey) {
      showError('أضف NEXT_PUBLIC_GEMINI_API_KEY في ملف .env.local وأعد تشغيل الخادم');
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const frames = await captureFrames(video, 4, 500);
      const result = await translateSign(frames, apiKey, model);
      const trimmed = result.trim();
      setText(trimmed || null);
      const isUnsure = trimmed === '?' || trimmed === '؟';
      if (trimmed && !isUnsure) {
        if (isSpeechAvailable()) speak(trimmed, voice, rate);
        setHistory((h) => [trimmed, ...h].slice(0, 10));
      }
    } catch (e) {
      const msg =
        e instanceof GeminiError ? e.message : 'حدث خطأ ما';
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
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      <UaeFlagBar />

      <div className="p-4 md:p-8">
        <header className="flex items-start justify-between max-w-7xl mx-auto mb-8 gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span aria-hidden="true" className="text-3xl">🇦🇪</span>
              <h1 className="text-4xl font-extrabold tracking-tight">إشارة</h1>
            </div>
            <p className="text-zinc-400 text-sm md:text-base">
              مترجم لغة الإشارة بالذكاء الاصطناعي — لأصحاب الهمم
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-zinc-300 select-none cursor-pointer">
              <input
                type="checkbox"
                checked={autoMode}
                onChange={(e) => setAutoMode(e.target.checked)}
                className="accent-[#00843D] w-4 h-4"
              />
              ترجمة تلقائية
            </label>
            <button
              onClick={() => setSettingsOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-sm"
            >
              ⚙ الإعدادات
            </button>
          </div>
        </header>

        <div className="max-w-7xl mx-auto grid md:grid-cols-[1fr_300px] gap-6">
          <div className="flex flex-col items-center gap-6">
            <WebcamFeed ref={webcamRef} onError={showError} />
            <TranslateButton
              onTrigger={translate}
              disabled={!apiKey}
              busy={busy}
            />
            <div className="min-h-[80px] flex items-center justify-center text-center px-2">
              <TranslationDisplay
                text={text}
                busy={busy}
                onReplay={() => text && replay(text)}
              />
            </div>
          </div>

          <aside className="bg-zinc-950 border border-zinc-900 rounded-2xl p-4 h-fit">
            <h2 className="text-sm font-semibold text-zinc-500 mb-3 tracking-wide">
              الترجمات الأخيرة
            </h2>
            <HistoryList items={history} onReplay={replay} />
          </aside>
        </div>

        <footer className="max-w-7xl mx-auto mt-12 pt-6 border-t border-zinc-900 text-xs text-zinc-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            مشروع مدرسي · مستوحى من رؤية الإمارات في تمكين أصحاب الهمم
          </span>
          <span className="text-zinc-600">
            {'"أصحاب الهمم قادرون على صناعة المستقبل"'}
          </span>
        </footer>
      </div>

      {error && (
        <div
          role="alert"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#CE1126] text-white px-5 py-2.5 rounded-lg shadow-xl border border-red-900/50"
        >
          {error}
        </div>
      )}

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onVoiceChange={setVoice}
        onRateChange={setRate}
        onModelChange={setModel}
      />
    </main>
  );
}
