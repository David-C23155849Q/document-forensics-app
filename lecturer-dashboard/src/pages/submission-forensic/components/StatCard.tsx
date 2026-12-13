
import type { ReactNode } from "react";

type StatCardProps = {
  label: string;
  value: string | number;
  description: string;
  icon: ReactNode;
  accent: string;
};

export default function StatCard({
  label,
  value,
  description,
  icon,
  accent,
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-lg shadow-black/10">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">
            {label}
          </p>

          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
            {value}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
