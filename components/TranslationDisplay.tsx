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
