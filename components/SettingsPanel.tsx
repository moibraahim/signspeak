'use client';
import { useEffect, useState } from 'react';
import { storage } from '@/lib/storage';
import { getVoices, onVoicesChanged } from '@/lib/speech';

type Props = {
  open: boolean;
  onClose: () => void;
  onVoiceChange: (name: string) => void;
  onRateChange: (rate: number) => void;
  onModelChange: (model: string) => void;
};

export function SettingsPanel({
  open,
  onClose,
  onVoiceChange,
  onRateChange,
  onModelChange,
}: Props) {
  const [voice, setVoice] = useState('');
  const [rate, setRate] = useState(1);
  const [model, setModel] = useState('gemini-2.5-flash');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    setVoice(storage.getVoice());
    setRate(storage.getRate());
    setModel(storage.getModel());
    const update = () => setVoices(getVoices());
    update();
    return onVoicesChanged(update);
  }, []);

  if (!open) return null;

  const arabicVoices = voices.filter((v) => v.lang.startsWith('ar'));
  const otherVoices = voices.filter((v) => !v.lang.startsWith('ar'));

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 rounded-2xl border border-zinc-700 max-w-md w-full p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">الإعدادات</h2>
          <span aria-hidden="true" className="text-2xl">⚙</span>
        </div>

        <label className="block">
          <span className="text-sm text-zinc-400">الصوت</span>
          <select
            value={voice}
            onChange={(e) => {
              const v = e.target.value;
              setVoice(v);
              storage.setVoice(v);
              onVoiceChange(v);
            }}
            className="mt-1 w-full px-3 py-2 bg-zinc-800 text-white rounded-lg border border-zinc-700 outline-none focus:border-[#00843D]"
          >
            <option value="">الافتراضي</option>
            {arabicVoices.length > 0 && (
              <optgroup label="أصوات عربية">
                {arabicVoices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </optgroup>
            )}
            {otherVoices.length > 0 && (
              <optgroup label="أصوات أخرى">
                {otherVoices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">
            سرعة النطق: {rate.toFixed(1)}x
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
            className="mt-1 w-full accent-[#00843D]"
          />
        </label>

        <label className="block">
          <span className="text-sm text-zinc-400">نموذج الذكاء الاصطناعي</span>
          <select
            value={model}
            onChange={(e) => {
              const v = e.target.value;
              setModel(v);
              storage.setModel(v);
              onModelChange(v);
            }}
            className="mt-1 w-full px-3 py-2 bg-zinc-800 text-white rounded-lg border border-zinc-700 outline-none focus:border-[#00843D]"
          >
            <option value="gemini-2.5-flash">gemini-2.5-flash (افتراضي)</option>
            <option value="gemini-2.5-pro">gemini-2.5-pro (أبطأ، أذكى)</option>
            <option value="gemini-flash-latest">gemini-flash-latest</option>
          </select>
        </label>

        <button
          onClick={onClose}
          className="w-full px-4 py-2.5 bg-[#00843D] hover:bg-[#00A350] text-white rounded-lg font-bold transition-colors"
        >
          تم
        </button>
      </div>
    </div>
  );
}
