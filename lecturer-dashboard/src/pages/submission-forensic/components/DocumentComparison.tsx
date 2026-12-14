
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  Plus,
  Minus,
  RefreshCw,
  AlertCircle,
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

type ChangeType = "insert" | "delete" | "replace" | "equal";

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
  const words = content ? content.split(/\s+/) : [];

  const changedRanges = operations
    .filter((operation) => {
      if (side === "before") {
        return (
          operation.op === "delete" ||
          operation.op === "replace"
        );
      }

      return (
        operation.op === "insert" ||
        operation.op === "replace"
      );
    })
    .map((operation) => ({
      start:
        side === "before"
          ? operation.old_start
          : operation.new_start,
      length:
        side === "before"
          ? operation.old_words.length
          : operation.new_words.length,
      type: operation.op,
    }));

  return (
    <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">
      {words.map((word, index) => {
        const changedRange = changedRanges.find(
          (range) =>
            index >= range.start &&
            index < range.start + range.length
        );

        let className = "";

        if (changedRange) {
          className =
            side === "before"
              ? "rounded bg-rose-500/20 px-0.5 text-rose-300 ring-1 ring-rose-500/30"
              : "rounded bg-emerald-500/20 px-0.5 text-emerald-300 ring-1 ring-emerald-500/30";
        }

        return (
          <span key={`${index}-${word}`}>
            <span className={className}>{word}</span>
            {index < words.length - 1 ? " " : ""}
          </span>
        );
      })}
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

  useEffect(() => {
    let cancelled = false;

    if (!event) {
      setComparison(null);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setComparison(null);

    Api.compareEvent(submissionId, event.id)
      .then((result) => {
        if (!cancelled) {
          setComparison(result);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(getApiError(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [submissionId, event?.id]);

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

  const hasChanges =
    (comparison?.diff?.length ?? 0) > 0;

  if (!event) {
    return (
      <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
        <div className="flex items-center gap-3">
          <ArrowLeftRight className="text-indigo-400" size={20} />
          <h2 className="font-semibold text-white">
            Before-and-After Comparison
          </h2>
        </div>

        <p className="mt-3 text-sm text-slate-400">
          Select an event from the activity timeline to compare
          the document immediately before and after that event.
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
        <div>
          <div className="flex items-center gap-2">
            <ArrowLeftRight
              size={20}
              className="text-indigo-400"
            />

            <h2 className="font-semibold text-white">
              Before-and-After Comparison
            </h2>
          </div>

          <p className="mt-1 text-xs text-slate-400">
            {getEventDescription(event)} · Event #{event.id}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setComparison(null);
            setError("");
            setLoading(true);

            Api.compareEvent(submissionId, event.id)
              .then(setComparison)
              .catch((err: unknown) =>
                setError(getApiError(err))
              )
              .finally(() => setLoading(false));
          }}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-400">
          <Loader2
            size={20}
            className="animate-spin text-indigo-400"
          />
          Reconstructing document versions...
        </div>
      )}

      {!loading && error && (
        <div className="m-5 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-rose-300">
            <AlertCircle size={17} />
            Comparison failed
          </div>

          <p className="mt-2 text-sm text-slate-400">
            {error}
          </p>
        </div>
      )}

      {!loading &&
        !error &&
        comparison &&
        comparison.comparison_available === false && (
          <div className="m-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <p className="text-sm font-medium text-amber-300">
              Comparison unavailable
            </p>

            <p className="mt-2 text-sm text-slate-400">
              There are not enough usable document snapshots
              around this event to reconstruct both versions.
            </p>
          </div>
        )}

      {!loading &&
        !error &&
        comparison &&
        comparison.comparison_available !== false && (
          <>
            <div className="grid grid-cols-2 gap-3 border-b border-white/10 p-5 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-800/70 p-3">
                <p className="text-xs text-slate-400">
                  Before
                </p>
                <p className="mt-1 text-xl font-semibold text-white">
                  {beforeWordCount.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500">
                  words
                </p>
              </div>

              <div className="rounded-xl bg-slate-800/70 p-3">
                <p className="text-xs text-slate-400">
                  After
                </p>
                <p className="mt-1 text-xl font-semibold text-white">
                  {afterWordCount.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-500">
                  words
                </p>
              </div>

              <div className="rounded-xl bg-emerald-500/5 p-3">
                <p className="flex items-center gap-1 text-xs text-emerald-400">
                  <Plus size={13} />
                  Inserted
                </p>
                <p className="mt-1 text-xl font-semibold text-emerald-300">
                  {summary?.inserted_words ?? 0}
                </p>
                <p className="text-[11px] text-slate-500">
                  words
                </p>
              </div>

              <div className="rounded-xl bg-rose-500/5 p-3">
                <p className="flex items-center gap-1 text-xs text-rose-400">
                  <Minus size={13} />
                  Deleted
                </p>
                <p className="mt-1 text-xl font-semibold text-rose-300">
                  {summary?.deleted_words ?? 0}
                </p>
                <p className="text-[11px] text-slate-500">
                  words
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <CheckCircle2
                  size={15}
                  className="text-emerald-400"
                />
                {summary?.total_change_operations ?? 0} change
                operations
              </div>

              <div className="flex flex-wrap gap-3 text-[11px]">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="h-2 w-2 rounded-sm bg-emerald-400" />
                  Inserted
                </span>

                <span className="flex items-center gap-1 text-rose-400">
                  <span className="h-2 w-2 rounded-sm bg-rose-400" />
                  Deleted
                </span>
              </div>
            </div>

            {!hasChanges && (
              <p className="px-5 pt-3 text-sm text-slate-400">
                No word-level differences were detected between
                these document states.
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-2">
              <div className="min-w-0 overflow-hidden rounded-xl border border-rose-500/20 bg-slate-950/60">
                <div className="border-b border-rose-500/20 bg-rose-500/5 px-4 py-3">
                  <h3 className="text-sm font-semibold text-rose-300">
                    Before the event
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {comparison.before?.timestamp
                      ? new Date(
                          comparison.before.timestamp
                        ).toLocaleString()
                      : "Previous recorded document state"}
                  </p>
                </div>

                <div className="max-h-[500px] overflow-y-auto p-4">
                  {renderDocument(
                    comparison.before?.content ?? "",
                    comparison.diff ?? [],
                    "before"
                  )}
                </div>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl border border-emerald-500/20 bg-slate-950/60">
                <div className="border-b border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
                  <h3 className="text-sm font-semibold text-emerald-300">
                    After the event
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {comparison.after?.timestamp
                      ? new Date(
                          comparison.after.timestamp
                        ).toLocaleString()
                      : "Next recorded document state"}
                  </p>
                </div>

                <div className="max-h-[500px] overflow-y-auto p-4">
                  {renderDocument(
                    comparison.after?.content ?? "",
                    comparison.diff ?? [],
                    "after"
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 px-5 py-4">
              <p className="text-xs text-slate-500">
                Net word-count change:{" "}
                <span className="font-semibold text-white">
                  {(summary?.net_word_change ?? 0) > 0 ? "+" : ""}
                  {summary?.net_word_change ?? 0}
                </span>
                {" · "}
                Replaced words:{" "}
                <span className="font-semibold text-white">
                  {summary?.replaced_words ?? 0}
                </span>
              </p>
            </div>
          </>
        )}
    </section>
  );
}
