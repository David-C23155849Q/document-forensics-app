
type DetailRowProps = {
  label: string;
  value: string | number | null | undefined;
};

export default function DetailRow({
  label,
  value,
}: DetailRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/5 py-3 last:border-0">
      <span className="text-xs text-slate-500">
        {label}
      </span>

      <span className="max-w-[65%] break-words text-right text-xs font-medium text-slate-200">
        {value ?? "—"}
      </span>
    </div>
  );
}
