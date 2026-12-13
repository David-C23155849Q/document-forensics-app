
import { useMemo, useState } from "react";
import {
  Search,
  X,
  Filter,
  Activity,
  Zap,
  ArrowDownWideNarrow,
  Clock,
} from "lucide-react";

import type { ForensicEventRow } from "../../../lib/api";
import TimelineEvent from "./TimelineEvent";

export type EventFilter =
  | "all"
  | "insertion"
  | "large"
  | "deletion"
  | "other";

type ActivityTimelineProps = {
  events: ForensicEventRow[];
  selectedEvent: ForensicEventRow | null;
  onSelectEvent: (event: ForensicEventRow) => void;
  eventFilter: EventFilter;
  onFilterChange: (filter: EventFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
};

// Adjust this threshold if you want to identify smaller or larger insertions.
const LARGE_INSERTION_THRESHOLD = 30;

const filters: {
  label: string;
  value: EventFilter;
}[] = [
  { label: "All", value: "all" },
  { label: "Insertions", value: "insertion" },
  { label: "Large insertions", value: "large" },
  { label: "Deletions", value: "deletion" },
  { label: "Other", value: "other" },
];

function countWords(text: string | null | undefined): number {
  if (!text?.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

function getAffectedWords(event: ForensicEventRow): number {
  const recordedCount = Number(event.words_affected);

  if (Number.isFinite(recordedCount) && recordedCount > 0) {
    return recordedCount;
  }

  return countWords(event.inserted_text);
}

function isInsertionEvent(event: ForensicEventRow): boolean {
  const type = event.event_type?.toLowerCase() ?? "";

  return (
    type.includes("insert") ||
    Boolean(event.inserted_text?.trim())
  );
}

function isDeletionEvent(event: ForensicEventRow): boolean {
  const type = event.event_type?.toLowerCase() ?? "";

  return (
    type.includes("delet") ||
    Boolean(event.deleted_text?.trim())
  );
}

function isLargeInsertion(event: ForensicEventRow): boolean {
  const type = event.event_type?.toLowerCase() ?? "";

  // Respect an explicitly recorded large-insertion event.
  if (type.includes("large") && type.includes("insert")) {
    return true;
  }

  return (
    isInsertionEvent(event) &&
    getAffectedWords(event) >= LARGE_INSERTION_THRESHOLD
  );
}

function matchesFilter(
  event: ForensicEventRow,
  filter: EventFilter
): boolean {
  if (filter === "all") return true;

  if (filter === "insertion") {
    return isInsertionEvent(event);
  }

  if (filter === "large") {
    return isLargeInsertion(event);
  }

  if (filter === "deletion") {
    return isDeletionEvent(event);
  }

  return !isInsertionEvent(event) && !isDeletionEvent(event);
}

function matchesSearch(
  event: ForensicEventRow,
  query: string
): boolean {
  if (!query.trim()) return true;

  const searchableText = [
    event.event_type,
    event.inserted_text,
    event.deleted_text,
    event.detection_method,
    event.source,
    event.sequence_number,
    event.words_affected,
    event.timestamp,
  ]
    .map((value) => String(value ?? ""))
    .join(" ")
    .toLowerCase();

  return searchableText.includes(query.trim().toLowerCase());
}

export default function ActivityTimeline({
  events,
  selectedEvent,
  onSelectEvent,
  eventFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
}: ActivityTimelineProps) {
  const [largestFirst, setLargestFirst] = useState(false);

  const largeInsertionCount = useMemo(
    () => events.filter(isLargeInsertion).length,
    [events]
  );

  const filteredEvents = useMemo(() => {
    const result = events
      .filter((event) => matchesFilter(event, eventFilter))
      .filter((event) => matchesSearch(event, searchQuery));

    if (largestFirst) {
      return [...result].sort(
        (a, b) => getAffectedWords(b) - getAffectedWords(a)
      );
    }

    return result;
  }, [events, eventFilter, searchQuery, largestFirst]);

  return (
    <section className="flex h-[700px] min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">

      {/* Header */}
      <div className="shrink-0 border-b border-white/10 bg-slate-900/95 p-5">

        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={17} className="text-indigo-400" />

              <h2 className="font-semibold text-white">
                Activity timeline
              </h2>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Showing {filteredEvents.length} of {events.length} recorded events
            </p>
          </div>

          <span className="shrink-0 rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300">
            {largestFirst ? "Largest first" : "Chronological"}
          </span>
        </div>

        {/* Large insertion summary */}
        <button
          type="button"
          onClick={() => {
            onFilterChange(
              eventFilter === "large" ? "all" : "large"
            );
            setLargestFirst(true);
          }}
          className={`mt-4 flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
            eventFilter === "large"
              ? "border-amber-400/40 bg-amber-400/15"
              : "border-amber-400/15 bg-amber-400/5 hover:bg-amber-400/10"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-400/10 p-2">
              <Zap size={17} className="text-amber-400" />
            </div>

            <div>
              <p className="text-sm font-semibold text-amber-300">
                Large insertions
              </p>

              <p className="mt-0.5 text-xs text-slate-400">
                {LARGE_INSERTION_THRESHOLD}+ words or explicitly flagged events
              </p>
            </div>
          </div>

          <span className="rounded-lg bg-amber-400/15 px-3 py-1.5 text-sm font-bold tabular-nums text-amber-300">
            {largeInsertionCount}
          </span>
        </button>

        {/* Search */}
        <div className="relative mt-4">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            type="text"
            value={searchQuery}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
            placeholder="Search activity, inserted text, event type..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 py-2.5 pl-9 pr-10 text-sm text-white outline-none placeholder:text-slate-600 transition focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-500/10"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="mt-4 flex items-center gap-2">
          <Filter size={14} className="shrink-0 text-slate-500" />

          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => {
              const active = eventFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => {
                    onFilterChange(filter.value);
                    if (filter.value === "large") {
                      setLargestFirst(true);
                    }
                  }}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? filter.value === "large"
                        ? "border border-amber-400/30 bg-amber-500/20 text-amber-300"
                        : "border border-indigo-400/30 bg-indigo-500/20 text-indigo-300"
                      : "border border-transparent bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sorting and filter controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setLargestFirst((previous) => !previous)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
              largestFirst
                ? "bg-amber-400/10 text-amber-300"
                : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
            }`}
          >
            {largestFirst ? (
              <ArrowDownWideNarrow size={14} />
            ) : (
              <Clock size={14} />
            )}

            {largestFirst ? "Largest insertions first" : "Chronological order"}
          </button>

          {(searchQuery || eventFilter !== "all" || largestFirst) && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                onFilterChange("all");
                setLargestFirst(false);
              }}
              className="text-xs font-medium text-indigo-400 transition hover:text-indigo-300"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Events */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "#475569 transparent",
        }}
      >
        {events.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
            <Activity size={30} className="mb-3 text-slate-600" />

            <p className="text-sm font-medium text-slate-300">
              No recorded activity
            </p>

            <p className="mt-1 max-w-[220px] text-xs text-slate-500">
              No document activity has been recorded for this submission.
            </p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
            <Search size={28} className="mb-3 text-slate-600" />

            <p className="text-sm font-medium text-slate-300">
              No matching events
            </p>

            <p className="mt-1 max-w-[240px] text-xs text-slate-500">
              Try another search term or change your event filters.
            </p>

            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                onFilterChange("all");
                setLargestFirst(false);
              }}
              className="mt-4 rounded-lg bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredEvents.map((event) => {
              const large = isLargeInsertion(event);
              const affectedWords = getAffectedWords(event);

              return (
                <div
                  key={event.id}
                  className={`rounded-xl transition ${
                    large
                      ? "border border-amber-400/25 bg-amber-400/[0.04] p-1"
                      : ""
                  }`}
                >
                  {large && (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        <Zap size={12} />
                        Large insertion
                      </span>

                      <span className="text-xs font-semibold tabular-nums text-amber-300">
                        {affectedWords.toLocaleString()} words
                      </span>
                    </div>
                  )}

                  <TimelineEvent
                    event={event}
                    selected={selectedEvent?.id === event.id}
                    onSelect={onSelectEvent}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="shrink-0 border-t border-white/10 bg-slate-900/95 px-4 py-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            {filteredEvents.length} events displayed
          </span>

          <span>
            {filteredEvents.length > 0
              ? "Scroll to explore activity"
              : "No events to display"}
          </span>
        </div>
      </div>
    </section>
  );
}
