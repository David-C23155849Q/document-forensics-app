
import { useMemo, useState } from "react";
import {
  Search,
  X,
  Activity,
  Zap,
  ArrowDownWideNarrow,
  Clock,
  SlidersHorizontal,
  RotateCcw,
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

const LARGE_INSERTION_THRESHOLD = 30;

const filters: { label: string; value: EventFilter }[] = [
  { label: "All events", value: "all" },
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

  return type.includes("insert") || Boolean(event.inserted_text?.trim());
}

function isDeletionEvent(event: ForensicEventRow): boolean {
  const type = event.event_type?.toLowerCase() ?? "";

  return type.includes("delet") || Boolean(event.deleted_text?.trim());
}

function isLargeInsertion(event: ForensicEventRow): boolean {
  const type = event.event_type?.toLowerCase() ?? "";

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
  if (filter === "insertion") return isInsertionEvent(event);
  if (filter === "large") return isLargeInsertion(event);
  if (filter === "deletion") return isDeletionEvent(event);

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

  const resetFilters = () => {
    onSearchChange("");
    onFilterChange("all");
    setLargestFirst(false);
  };

  const handleFilterChange = (filter: EventFilter) => {
    onFilterChange(filter);
    setLargestFirst(filter === "large");
  };

  return (
    <section className="flex h-[700px] min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">

      {/* Compact header */}
      <div className="shrink-0 border-b border-slate-200 p-4 dark:border-slate-800">

        {/* Title */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-50 p-2 dark:bg-indigo-500/10">
              <Activity size={17} className="text-indigo-600 dark:text-indigo-400" />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Activity timeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {filteredEvents.length} of {events.length} events
              </p>
            </div>
          </div>

          {largeInsertionCount > 0 && (
            <button
              type="button"
              onClick={() => handleFilterChange(
                eventFilter === "large" ? "all" : "large"
              )}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                eventFilter === "large"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300"
                  : "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-800 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-amber-400/10 dark:hover:text-amber-300"
              }`}
              title="Show large insertions"
            >
              <Zap size={13} />
              {largeInsertionCount}
            </button>
          )}
        </div>

        {/* Search and sort */}
        <div className="mt-4 flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            />

            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search events..."
              aria-label="Search events"
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setLargestFirst((previous) => !previous)}
            aria-pressed={largestFirst}
            title={largestFirst ? "Sort chronologically" : "Sort largest insertions first"}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-medium transition ${
              largestFirst
                ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
            }`}
          >
            {largestFirst ? (
              <ArrowDownWideNarrow size={14} />
            ) : (
              <Clock size={14} />
            )}
            <span className="hidden sm:inline">
              {largestFirst ? "Largest first" : "Chronological"}
            </span>
          </button>
        </div>

        {/* Filters */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <SlidersHorizontal size={14} className="shrink-0 text-slate-400 dark:text-slate-500" />

            <select
              value={eventFilter}
              onChange={(event) => handleFilterChange(event.target.value as EventFilter)}
              aria-label="Filter events"
              className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {filters.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>

            {eventFilter === "large" && (
              <span className="hidden text-[11px] text-amber-700 dark:text-amber-300 sm:inline">
                {LARGE_INSERTION_THRESHOLD}+ words · Review threshold
              </span>
            )}
          </div>

          {(searchQuery || eventFilter !== "all" || largestFirst) && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex shrink-0 items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <RotateCcw size={12} />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "#94a3b8 transparent",
        }}
      >
        {events.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
            <Activity size={28} className="mb-3 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No recorded activity
            </p>
            <p className="mt-1 max-w-[220px] text-xs text-slate-500">
              No document activity has been recorded for this submission.
            </p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center">
            <Search size={27} className="mb-3 text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No matching events
            </p>
            <p className="mt-1 max-w-[240px] text-xs text-slate-500">
              Try another search or change your filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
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
                      ? "border border-amber-200 bg-amber-50/50 p-1 dark:border-amber-400/20 dark:bg-amber-400/[0.04]"
                      : ""
                  }`}
                >
                  {large && (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        <Zap size={12} />
                        Large insertion
                      </span>

                      <span className="text-xs font-semibold tabular-nums text-amber-800 dark:text-amber-300">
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

      {/* Minimal footer */}
      <div className="shrink-0 border-t border-slate-200 px-4 py-2 dark:border-slate-800">
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {filteredEvents.length} events displayed
        </p>
      </div>
    </section>
  );
}
