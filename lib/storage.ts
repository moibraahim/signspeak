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
  getModel: () => {
    const stored = get(KEYS.model);
    const deprecated = ['gemini-2.0-flash', 'gemini-1.5-flash'];
    if (!stored || deprecated.includes(stored)) return 'gemini-2.5-flash';
    return stored;
  },
  setModel: (v: string) => set(KEYS.model, v),
};
