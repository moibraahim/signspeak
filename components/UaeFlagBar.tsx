export function UaeFlagBar() {
  return (
    <div
      aria-hidden="true"
      className="w-full h-1.5 grid grid-cols-4 shadow-[0_2px_12px_rgba(0,150,57,0.25)]"
    >
      <div className="bg-[#CE1126]" />
      <div className="bg-[#00843D]" />
      <div className="bg-white" />
      <div className="bg-black" />
    </div>
  );
}
