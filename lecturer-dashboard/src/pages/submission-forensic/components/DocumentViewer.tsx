
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FileText,
  Loader2,
  AlertCircle,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Highlighter,
  Clipboard,
  Layers,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import type { ForensicEventRow } from "../../../lib/api";
import type { HighlightedText } from "../forensicTypes";

type DocumentViewerProps = {
  documentText: string;
  highlightedText: HighlightedText | null;
  loading: boolean;
  error: string;
  events?: ForensicEventRow[];
};

type ViewerMode =
  | "full"
  | "insertions"
  | "copy-paste"
  | "all";

type EvidenceRange = {
  id: string;
  start: number;
  end: number;
  text: string;
  words: number;
  characters: number;
  timestamp?: string;
  revision?: number | null;
  confidence?: string;
  type: string;
};

export default function DocumentViewer({
  documentText,
  highlightedText,
  loading,
  error,
  events = [],
}: DocumentViewerProps) {
  const viewerRef = useRef<HTMLElement>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mode, setMode] = useState<ViewerMode>("insertions");
  const [activeIndex, setActiveIndex] = useState(0);




  // Find each insertion passage in the reconstructed final document.
  const insertionRanges = useMemo<EvidenceRange[]>(() => {
    if (!documentText) return [];

    const ranges: EvidenceRange[] = [];

    const insertionEvents = events
      .filter(
        (event) =>
          event.event_type === "large_insertion" &&
          Boolean(event.inserted_text?.trim())
      )
      .sort(
        (a, b) =>
          (a.sequence_number ?? a.id) -
          (b.sequence_number ?? b.id)
      );

    for (const event of insertionEvents) {
      const insertedText = event.inserted_text?.trim();

      if (!insertedText) continue;

      const start = documentText.indexOf(insertedText);

      if (start === -1) continue;

      const end = start + insertedText.length;

      // Prevent overlapping highlights.
      const overlaps = ranges.some(
        (range) => start < range.end && end > range.start
      );

      if (overlaps) continue;

      ranges.push({
        id: String(event.id),
        start,
        end,
        text: insertedText,
        words: event.words_affected,
        characters: event.characters_affected,
        timestamp: event.timestamp,
        revision: event.document_revision,
        confidence: event.classification_confidence,
        type: event.event_type,
      });
    }

    return ranges.sort((a, b) => a.start - b.start);
  }, [documentText, events]);

  // Include the currently selected event in the all-evidence view
  // if it is not already represented by a large insertion.
  const selectedRange = useMemo<EvidenceRange | null>(() => {
    if (!documentText || !highlightedText?.highlighted?.trim()) {
      return null;
    }

    const text = highlightedText.highlighted.trim();
    const start = documentText.indexOf(text);

    if (start === -1) return null;

    const end = start + text.length;

    const alreadyIncluded = insertionRanges.some(
      (range) => start < range.end && end > range.start
    );

    if (alreadyIncluded) return null;

    return {
      id: "selected-event",
      start,
      end,
      text,
      words: text.split(/\s+/).filter(Boolean).length,
      characters: text.length,
      type: "selected_activity",
    };
  }, [documentText, highlightedText, insertionRanges]);

  const allRanges = useMemo(
    () =>
      [
        ...insertionRanges,
        ...(selectedRange ? [selectedRange] : []),
      ].sort((a, b) => a.start - b.start),
    [insertionRanges, selectedRange]
  );

  const visibleRanges =
    mode === "full"
      ? []
      : mode === "all"
        ? allRanges
        : insertionRanges;

  const activeEvidence = visibleRanges[activeIndex] ?? null;

  // Keep fullscreen state synchronized with the browser.
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        document.fullscreenElement === viewerRef.current
      );
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  // Enter or exit fullscreen.
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      if (viewerRef.current?.requestFullscreen) {
        await viewerRef.current.requestFullscreen();
      }
    } catch (fullscreenError) {
      console.error(
        "Unable to toggle document fullscreen:",
        fullscreenError
      );
    }
  };

  // Navigate between evidence passages.
  const navigateEvidence = (direction: -1 | 1) => {
    if (!visibleRanges.length) return;

    setActiveIndex((current) => {
      return (
        (current + direction + visibleRanges.length) %
        visibleRanges.length
      );
    });
  };

  // Reset navigation when switching viewer modes.
  const changeMode = (nextMode: ViewerMode) => {
    setMode(nextMode);
    setActiveIndex(0);
  };

  // Scroll the active evidence passage into view.
  useEffect(() => {
    if (!activeEvidence) return;

    const element = document.getElementById(
      `document-evidence-${activeEvidence.id}`
    );

    element?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activeEvidence]);

  // Render document text with all matching evidence highlighted.
  // Convert Word paragraph separators into visible paragraph spacing.
// This preserves the original text positions used by evidence highlighting.
const renderTextSegment = (
  text: string,
  keyPrefix: string
): React.ReactNode[] => {
  const parts = text.split(/(\r\n|\r|\n)/g);

  return parts.map((part, index) => {
    if (!part) return null;

    if (/^(\r\n|\r|\n)$/.test(part)) {
      return (
        <span key={`${keyPrefix}-break-${index}`}>
          <br />
          <br />
        </span>
      );
    }

    return (
      <span key={`${keyPrefix}-text-${index}`}>
        {part}
      </span>
    );
  });
};


// Render document text while preserving evidence highlighting.
const renderDocument = () => {
  if (!documentText) return null;

  if (!visibleRanges.length) {
    return renderTextSegment(documentText, "document");
  }

  const elements: React.ReactNode[] = [];
  let cursor = 0;

  visibleRanges.forEach((range, index) => {
    if (range.start < cursor) return;

    if (range.start > cursor) {
      elements.push(
        ...renderTextSegment(
          documentText.slice(cursor, range.start),
          `before-${range.id}`
        )
      );
    }

    const isActive = index === activeIndex;

    elements.push(
      <mark
        key={range.id}
        id={`document-evidence-${range.id}`}
        title={`Evidence ${index + 1}: ${range.words} words`}
        className={`rounded-sm border-b-2 px-1 py-0.5 transition-colors ${
          isActive
            ? "border-amber-600 bg-amber-300 text-amber-950 ring-2 ring-amber-400/50"
            : "border-emerald-500 bg-emerald-200 text-emerald-950"
        }`}
      >
        {renderTextSegment(
          documentText.slice(range.start, range.end),
          `evidence-${range.id}`
        )}
      </mark>
    );

    cursor = range.end;
  });

  if (cursor < documentText.length) {
    elements.push(
      ...renderTextSegment(
        documentText.slice(cursor),
        "document-end"
      )
    );
  }

  return elements;
};

  const formatTimestamp = (timestamp?: string) => {
    if (!timestamp) return "Not available";

    const date = new Date(timestamp);

    return Number.isNaN(date.getTime())
      ? "Not available"
      : date.toLocaleString();
  };

  const unmatchedCount =
    events.filter(
      (event) =>
        event.event_type === "large_insertion" &&
        Boolean(event.inserted_text?.trim())
    ).length - insertionRanges.length;

  return (
    <section
      ref={viewerRef}
      className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900 ${
        isFullscreen
          ? "h-screen w-screen rounded-none"
          : "h-[700px]"
      }`}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-lg bg-indigo-500/10 p-2">
            <FileText
              size={19}
              className="text-indigo-500"
            />
          </div>

          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Document examination
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Reconstructed document and recorded evidence
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={
            isFullscreen
              ? "Exit fullscreen (Esc)"
              : "View document fullscreen"
          }
          aria-label={
            isFullscreen
              ? "Exit fullscreen"
              : "View document fullscreen"
          }
          className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
        >
          {isFullscreen ? (
            <>
              <Minimize2 size={16} />
              <span className="hidden sm:inline">
                Exit fullscreen
              </span>
            </>
          ) : (
            <>
              <Maximize2 size={16} />
              <span className="hidden sm:inline">
                Fullscreen
              </span>
            </>
          )}
        </button>
      </div>

      {/* Viewer modes */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-white/10">
        <button
          type="button"
          onClick={() => changeMode("full")}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
            mode === "full"
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          }`}
        >
          <Eye size={14} />
          Full document
        </button>

        <button
          type="button"
          onClick={() => changeMode("insertions")}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
            mode === "insertions"
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          }`}
        >
          <Highlighter size={14} />
          Large insertions
        </button>

        <button
          type="button"
          onClick={() => changeMode("copy-paste")}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
            mode === "copy-paste"
              ? "bg-amber-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          }`}
        >
          <Clipboard size={14} />
          Copy/paste indicators
        </button>

        <button
          type="button"
          onClick={() => changeMode("all")}
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
            mode === "all"
              ? "bg-violet-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
          }`}
        >
          <Layers size={14} />
          All evidence
        </button>
      </div>

      {/* Evidence navigation */}
      {mode !== "full" && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-slate-950/40">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {visibleRanges.length
                ? `Evidence ${activeIndex + 1} of ${visibleRanges.length}`
                : "No matching evidence"}
            </span>

            {visibleRanges.length > 0 && (
              <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                {visibleRanges.reduce(
                  (total, item) => total + item.words,
                  0
                )}{" "}
                words
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!visibleRanges.length}
              onClick={() => navigateEvidence(-1)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              title="Previous evidence"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              disabled={!visibleRanges.length}
              onClick={() => navigateEvidence(1)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              title="Next evidence"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Scrollable document area */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-100 p-4 dark:bg-slate-950/50 sm:p-6"
        style={{
          scrollbarWidth: "thin",
        }}
      >
        {loading ? (
          <div className="flex h-full min-h-[300px] items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 size={18} className="animate-spin" />
            Reconstructing document...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-amber-400/30 bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-400/5 dark:text-amber-300">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle size={16} />
              Reconstruction error
            </div>

            <p className="mt-2">{error}</p>
          </div>
        ) : !documentText ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
            <FileText size={32} className="text-slate-400" />

            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              No document snapshot is available.
            </p>

            <p className="mt-1 text-xs text-slate-500">
              A recorded snapshot may not exist for this event.
            </p>
          </div>
        ) : (
          <div
            className={`mx-auto min-h-full rounded-xl bg-white text-slate-800 shadow-lg ${
              isFullscreen
                ? "max-w-5xl px-8 py-10 sm:px-16 sm:py-14"
                : "max-w-3xl p-6 sm:p-10"
            }`}
          >
            {/* Document heading */}
            <div className="mb-8 border-b border-slate-200 pb-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Reconstructed document
              </p>

              <p className="mt-2 text-[10px] text-slate-400">
                {documentText.split(/\s+/).filter(Boolean).length} words
                {" · "}
                {documentText.length.toLocaleString()} characters
              </p>
            </div>

            {/* Document content */}
            <div
              className={`whitespace-pre-wrap break-words font-serif ${
                isFullscreen
                  ? "text-base leading-9 sm:text-lg sm:leading-10"
                  : "text-sm leading-8"
              }`}
            >
              {renderDocument()}
            </div>

            {/* Evidence explanation */}
            {mode !== "full" && visibleRanges.length > 0 && (
              <div className="mt-10 border-t border-slate-200 pt-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Highlighter size={15} className="text-emerald-600" />
                  Evidence examination
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  Highlighted passages correspond to recorded document
                  insertion events. Large insertions may indicate
                  copy/paste activity, but do not independently prove
                  that clipboard content was pasted or establish
                  authorship.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Evidence details */}
      {!loading &&
        !error &&
        documentText &&
        mode !== "full" &&
        activeEvidence && (
          <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 dark:border-white/10 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  size={15}
                  className="text-emerald-600"
                />

                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {activeEvidence.type === "selected_activity"
                    ? "Selected activity"
                    : "Large insertion"}
                </span>

                {activeEvidence.confidence && (
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-300">
                    {activeEvidence.confidence} confidence
                  </span>
                )}
              </div>

              <span className="text-[10px] text-slate-500">
                {activeEvidence.words} words ·{" "}
                {activeEvidence.characters} characters
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[10px] text-slate-500">
              {activeEvidence.timestamp && (
                <span>
                  Recorded: {formatTimestamp(activeEvidence.timestamp)}
                </span>
              )}

              {activeEvidence.revision != null && (
                <span>
                  Document revision: {activeEvidence.revision}
                </span>
              )}
            </div>

            {unmatchedCount > 0 && (
              <div className="mt-2 flex items-center gap-2 text-[10px] text-amber-700 dark:text-amber-400">
                <AlertTriangle size={13} />
                {unmatchedCount} insertion passage(s) could not be
                located in this reconstructed document.
              </div>
            )}
          </div>
        )}

      {/* Footer */}
      {!loading && !error && documentText && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-slate-900">
          <span className="text-xs text-slate-500">
            {mode === "full"
              ? "Full document view"
              : `${visibleRanges.length} highlighted evidence passage(s)`}
          </span>

          <span className="text-xs text-slate-500">
            {isFullscreen
              ? "Press Esc to exit fullscreen"
              : "Scroll to read document"}
          </span>
        </div>
      )}
    </section>
  );
}
