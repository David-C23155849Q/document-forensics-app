
import type { ForensicEventRow } from "../../../lib/api";
import {
  DEFAULT_EVENT_CONFIG,
  EVENT_CONFIG,
} from "../forensicConfig";
import { eventLabel, formatTime } from "../forensicUtils";

type TimelineEventProps = {
  event: ForensicEventRow;
  selected: boolean;
  onSelect: (event: ForensicEventRow) => void;
};

export default function TimelineEvent({
  event,
  selected,
  onSelect,
}: TimelineEventProps) {
  const config =
    EVENT_CONFIG[event.event_type] ?? DEFAULT_EVENT_CONFIG;

  const Icon = config.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(event)}
      className={`group w-full rounded-xl border p-3 text-left transition ${
        selected
          ? "border-indigo-400/40 bg-indigo-500/10"
          : "border-white/5 bg-slate-950/30 hover:border-white/10 hover:bg-white/[0.03]"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${config.bg} ${config.color}`}
        >
          <Icon className="w-4 h-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-sm font-medium text-slate-200">
              {eventLabel(event.event_type)}
            </p>

            <span className="shrink-0 text-[11px] text-slate-500">
              {formatTime(event.timestamp)}
            </span>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            {event.words_affected ?? 0} words affected
          </p>

          {event.event_type === "large_insertion" && (
            <span className="mt-2 inline-flex rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
              Large insertion
            </span>
          )}

          {event.event_type === "large_deletion" && (
            <span className="mt-2 inline-flex rounded-full border border-rose-400/20 bg-rose-400/10 px-2 py-0.5 text-[10px] font-medium text-rose-300">
              Large deletion
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
