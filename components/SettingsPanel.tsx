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
