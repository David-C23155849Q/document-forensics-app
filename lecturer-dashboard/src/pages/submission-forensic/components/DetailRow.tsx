type DetailRowProps = {
  label: string;
  value: string | number | null | undefined;
};

export default function DetailRow({
  label,
  value,
}: DetailRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3 last:border-0 dark:border-slate-800/70">
      <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </span>

      <span className="min-w-0 max-w-[65%] break-words text-right text-xs font-semibold text-slate-800 dark:text-slate-200">
        {value ?? "—"}
      </span>
    </div>
  );
}