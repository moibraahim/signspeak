'use client';

type Props = {
  items: string[];
  onReplay: (text: string) => void;
};

export function HistoryList({ items, onReplay }: Props) {
  if (items.length === 0) {
    return (
      <div className="text-zinc-600 text-sm">لا توجد ترجمات بعد</div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={`${i}-${item}`}>
          <button
            onClick={() => onReplay(item)}
            className="w-full text-right px-3 py-2 rounded-lg text-zinc-200 hover:bg-zinc-900 hover:text-[#00C460] transition-colors border border-transparent hover:border-zinc-800"
          >
            {item}
          </button>
        </li>
      ))}
    </ul>
  );
}
