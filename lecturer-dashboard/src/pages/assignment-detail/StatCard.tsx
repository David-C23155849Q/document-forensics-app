
import type { ElementType } from "react";

interface StatCardProps {
  title: string;
  value: number | string;
  description: string;
  icon: ElementType;
  accent: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
}: StatCardProps) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {title}
        </p>

        <div className={`shrink-0 rounded-lg p-2 ${accent}`}>
          <Icon size={17} strokeWidth={2} />
        </div>
      </div>

      <p className="mt-3 truncate text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>

      <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-500">
        {description}
      </p>
    </div>
  );
}
