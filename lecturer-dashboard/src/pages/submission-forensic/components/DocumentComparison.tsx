import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  Plus,
  Minus,
  RefreshCw,
  AlertCircle,
  FileText,
} from "lucide-react";

import {
  Api,
  getApiError,
  type DocumentComparison as DocumentComparisonData,
  type DocumentDiffOperation,
  type ForensicEventRow,
} from "../../../lib/api";

type Props = {
  submissionId: number;
  event: ForensicEventRow | null;
};

function getWordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function getEventDescription(event: ForensicEventRow): string {
  const type = event.event_type.toLowerCase();

  if (type.includes("insertion") || type === "insert") {
    return "Insertion event";
  }

  if (type.includes("deletion") || type === "delete") {
    return "Deletion event";
  }

  return event.event_type.replace(/_/g, " ");
}


function renderDocument(
  content: string,
  operations: DocumentDiffOperation[],
  side: "before" | "after"
) {
  const changedRanges = operations
    .filter((operation) => {
      if (side === "before") {
        return operation.op === "delete" || operation.op === "replace";
      }

      return operation.op === "insert" || operation.op === "replace";
    })
    .map((operation) => ({
      start:
        side === "before" ? operation.old_start : operation.new_start,
      length:
        side === "before"
          ? operation.old_words.length
          : operation.new_words.length,
    }));

  // Preserve original whitespace and paragraph separators.
  const tokens = content.match(/\s+|\S+/g) ?? [];

  let wordIndex = 0;

  return (
    <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">
      {tokens.map((token, tokenIndex) => {
        // Preserve spaces, tabs and paragraph boundaries.
        if (/^\s+$/.test(token)) {
          const parts = token.split(/(\r\n|\r|\n)/g);

          return (
            <span key={`whitespace-${tokenIndex}`}>
              {parts.map((part, partIndex) => {
                if (!part) return null;

                if (/^(\r\n|\r|\n)$/.test(part)) {
                  return (
                    <span key={`break-${partIndex}`}>
                      <br />
                      <br />
                    </span>
                  );
                }

                return (
                  <span key={`space-${partIndex}`}>
                    {part}
                  </span>
                );
              })}
            </span>
          );
        }

        // Preserve the original word-based diff positions.
        const currentWordIndex = wordIndex++;

        const changed = changedRanges.some(
          (range) =>
            currentWordIndex >= range.start &&
            currentWordIndex < range.start + range.length
        );

        const highlightClass = changed
          ? side === "before"
            ? "rounded bg-rose-100 px-0.5 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-500/30"
            : "rounded bg-emerald-100 px-0.5 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-500/30"
          : "";

        return (
          <span key={`word-${tokenIndex}`} className={highlightClass}>
            {token}
          </span>
        );
      })}
    </div>
  );
}



function StatCard({
  label,
  value,
  type,
}: {
  label: string;
  value: number;
  type: "default" | "insert" | "delete";
}) {
  const styles = {
    default: {
      container: "bg-slate-50 dark:bg-slate-800/60",
      label: "text-slate-500 dark:text-slate-400",
      value: "text-slate-900 dark:text-white",
      icon: null,
    },
    insert: {
      container: "bg-emerald-50 dark:bg-emerald-500/5",
      label: "text-emerald-700 dark:text-emerald-400",
      value: "text-emerald-700 dark:text-emerald-300",
      icon: <Plus size={13} />,
    },
    delete: {
      container: "bg-rose-50 dark:bg-rose-500/5",
      label: "text-rose-700 dark:text-rose-400",
      value: "text-rose-700 dark:text-rose-300",
      icon: <Minus size={13} />,
    },
  }[type];

  return (
    <div className={`min-w-0 rounded-xl p-3 ${styles.container}`}>
      <p className={`flex items-center gap-1.5 text-xs font-medium ${styles.label}`}>
        {styles.icon}
        {label}
      </p>

      <p className={`mt-1.5 text-xl font-semibold tabular-nums ${styles.value}`}>
        {value.toLocaleString()}
      </p>

      <p className="text-[11px] text-slate-500 dark:text-slate-500">
        words
      </p>
    </div>
  );
}

function DocumentPanel({
  title,
  timestamp,
  content,
  operations,
  side,
}: {
  title: string;
  timestamp?: string | null;
  content: string;
  operations: DocumentDiffOperation[];
  side: "before" | "after";
}) {
  const before = side === "before";

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/50">
      <div
        className={`border-b px-4 py-3 ${
          before
            ? "border-rose-200 bg-rose-50 dark:border-rose-500/20 dark:bg-rose-500/5"
            : "border-emerald-200 bg-emerald-50 dark:border-emerald-500/20 dark:bg-emerald-500/5"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3
            className={`text-sm font-semibold ${
              before
                ? "text-rose-700 dark:text-rose-300"
                : "text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {title}
          </h3>

          <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            {before ? "Previous state" : "Updated state"}
          </span>
        </div>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {timestamp
            ? new Date(timestamp).toLocaleString()
            : before
              ? "Previous recorded document state"
              : "Next recorded document state"}
        </p>
      </div>

      <div className="max-h-[500px] min-h-[180px] overflow-y-auto p-4">
        {content ? (
          renderDocument(content, operations, side)
        ) : (
          <p className="text-sm italic text-slate-400">
            No document content is available for this state.
          </p>
        )}
      </div>
    </div>
  );
}

export default function DocumentComparison({
  submissionId,
  event,
}: Props) {
  const [comparison, setComparison] =
    useState<DocumentComparisonData | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadComparison = useCallback(
    async (isActive: () => boolean) => {
      if (!event) return;

      setLoading(true);
      setError("");

      try {
        const result = await Api.compareEvent(submissionId, event.id);

        if (isActive()) {
          setComparison(result);
        }
      } catch (err: unknown) {
        if (isActive()) {
          setError(getApiError(err));
          setComparison(null);
        }
      } finally {
        if (isActive()) {
          setLoading(false);
        }
      }
    },
    [submissionId, event?.id]
  );

  useEffect(() => {
    let active = true;

    if (!event) {
      setComparison(null);
      setError("");
      setLoading(false);
      return;
    }

    setComparison(null);

    void loadComparison(() => active);

    return () => {
      active = false;
    };
  }, [loadComparison, event]);

  const summary = comparison?.summary;

  const beforeWordCount = useMemo(
    () =>
      comparison?.before?.word_count ??
      getWordCount(comparison?.before?.content ?? ""),
    [comparison]
  );

  const afterWordCount = useMemo(
    () =>
      comparison?.after?.word_count ??
      getWordCount(comparison?.after?.content ?? ""),
    [comparison]
  );

  const hasChanges = (comparison?.diff?.length ?? 0) > 0;

  const handleRefresh = () => {
    let active = true;

    void loadComparison(() => active);

    return () => {
      active = false;
    };
  };

  if (!event) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center gap-2.5">
          <ArrowLeftRight size={19} className="text-indigo-500" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Before-and-After Comparison
          </h2>
        </div>

        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center dark:border-slate-800">
          <FileText size={28} className="text-slate-400" />

          <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            No event selected
          </p>

          <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
            Select an event from the activity timeline to compare the
            document states before and after that event.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
            <ArrowLeftRight size={18} />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              Before-and-After Comparison
            </h2>

            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {getEventDescription(event)} · Event #{event.id}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw
            size={13}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center gap-3 px-5 py-14">
          <Loader2 size={24} className="animate-spin text-indigo-500" />

          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Reconstructing document versions
          </p>

          <p className="text-xs text-slate-500">
            Comparing recorded document states...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-500/20 dark:bg-rose-500/5">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
            <AlertCircle size={16} />
            Comparison failed
          </div>

          <p className="mt-2 text-xs leading-5 text-rose-700/80 dark:text-rose-300/70">
            {error}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            className="mt-3 text-xs font-semibold text-rose-700 underline underline-offset-4 dark:text-rose-300"
          >
            Try again
          </button>
        </div>
      )}

      {/* Unavailable */}
      {!loading &&
        !error &&
        comparison?.comparison_available === false && (
          <div className="m-4 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              Comparison unavailable
            </p>

            <p className="mt-1 text-xs leading-5 text-amber-800/80 dark:text-amber-300/70">
              There are not enough usable document snapshots around this
              event to reconstruct both versions.
            </p>
          </div>
        )}

      {/* Comparison */}
      {!loading &&
        !error &&
        comparison &&
        comparison.comparison_available !== false && (
          <>
            <div className="grid grid-cols-2 gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-4">
              <StatCard
                label="Before"
                value={beforeWordCount}
                type="default"
              />

              <StatCard
                label="After"
                value={afterWordCount}
                type="default"
              />

              <StatCard
                label="Inserted"
                value={summary?.inserted_words ?? 0}
                type="insert"
              />

              <StatCard
                label="Deleted"
                value={summary?.deleted_words ?? 0}
                type="delete"
              />
            </div>

            {/* Diff summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <CheckCircle2 size={15} className="text-emerald-500" />

                <span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {summary?.total_change_operations ?? 0}
                  </strong>{" "}
                  change operations detected
                </span>
              </div>

              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <span className="h-2 w-2 rounded-sm bg-emerald-500" />
                  Inserted
                </span>

                <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                  <span className="h-2 w-2 rounded-sm bg-rose-500" />
                  Deleted
                </span>
              </div>
            </div>

            {!hasChanges && (
              <p className="mx-4 mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                No word-level differences were detected between these
                document states.
              </p>
            )}

            {/* Document panels */}
            <div className="grid grid-cols-1 gap-4 p-4 xl:grid-cols-2">
              <DocumentPanel
                title="Before the event"
                timestamp={comparison.before?.timestamp}
                content={comparison.before?.content ?? ""}
                operations={comparison.diff ?? []}
                side="before"
              />

              <DocumentPanel
                title="After the event"
                timestamp={comparison.after?.timestamp}
                content={comparison.after?.content ?? ""}
                operations={comparison.diff ?? []}
                side="after"
              />
            </div>

            {/* Footer */}
            <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Net word change:{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {(summary?.net_word_change ?? 0) > 0 ? "+" : ""}
                    {summary?.net_word_change ?? 0}
                  </strong>
                </span>

                <span>
                  Replaced words:{" "}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {summary?.replaced_words ?? 0}
                  </strong>
                </span>
              </div>
            </div>
          </>
        )}
    </section>
  );
}