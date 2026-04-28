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
