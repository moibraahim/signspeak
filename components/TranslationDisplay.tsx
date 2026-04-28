'use client';

type Props = {
  text: string | null;
  busy: boolean;
  onReplay: () => void;
};

export function TranslationDisplay({ text, busy, onReplay }: Props) {
  if (busy) {
    return (
      <div className="text-3xl text-zinc-500 font-light">
        ...جاري الترجمة
      </div>
    );
  }
  if (!text) {
    return (
      <div className="text-2xl text-zinc-600 font-light">
        اضغط الزر وقم بالإشارة أمام الكاميرا
      </div>
    );
  }
  const trimmed = text.trim();
  if (trimmed === '?' || trimmed === '؟') {
    return <div className="text-3xl text-zinc-400">🤔 لست متأكدًا</div>;
  }
  return (
    <button
      onClick={onReplay}
      className="text-5xl md:text-6xl font-extrabold text-white hover:text-[#00C460] transition-colors text-center px-4 leading-tight"
    >
      {text}
    </button>
  );
}
