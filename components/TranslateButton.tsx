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
