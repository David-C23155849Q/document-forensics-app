
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileText,
  Layers3,
} from "lucide-react";

type ForensicIndicatorsProps = {
  largeInsertions: number;
  largeDeletions: number;
  totalEvents: number;
  longestInactivity: number;
};

export default function ForensicIndicators({
  largeInsertions,
  largeDeletions,
  totalEvents,
  longestInactivity,
}: ForensicIndicatorsProps) {
  const hasLargeChanges =
    largeInsertions > 0 || largeDeletions > 0;

  const indicators = [
    {
      label: "Large insertions",
      value: largeInsertions,
      description: "Substantial text additions recorded",
      icon: Layers3,
      color: "text-amber-400",
    },
    {
      label: "Large deletions",
      value: largeDeletions,
      description: "Substantial text removals recorded",
      icon: AlertTriangle,
      color: "text-rose-400",
    },
    {
      label: "Recorded events",
      value: totalEvents,
      description: "Document activity entries",
      icon: FileText,
      color: "text-sky-400",
    },
    {
      label: "Longest inactivity",
      value: `${longestInactivity} min`,
      description: "Longest recorded idle period",
      icon: Clock3,
      color: "text-violet-400",
    },
  ];

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400">
          <FileText size={19} />
        </div>

        <div>
          <h2 className="font-semibold text-white">
            Forensic indicators
          </h2>
          <p className="text-xs text-slate-500">
            Evidence from recorded document activity
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {indicators.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-white/5 bg-slate-950/40 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  {item.label}
                </span>

                <Icon size={16} className={item.color} />
              </div>

              <p className="mt-3 text-xl font-semibold text-white">
                {item.value}
              </p>

              <p className="mt-1 text-[11px] text-slate-500">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        {hasLargeChanges ? (
          <AlertTriangle
            size={17}
            className="mt-0.5 shrink-0 text-amber-400"
          />
        ) : (
          <CheckCircle2
            size={17}
            className="mt-0.5 shrink-0 text-emerald-400"
          />
        )}

        <div>
          <p className="text-sm font-medium text-slate-200">
            {hasLargeChanges
              ? "Substantial document changes recorded"
              : "No substantial changes recorded"}
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            {hasLargeChanges
              ? "Review the relevant events and document snapshots to understand the context of these changes."
              : "No large insertion or deletion events are currently recorded. This does not establish how the document was authored."}
          </p>
        </div>
      </div>
    </section>
  );
}
