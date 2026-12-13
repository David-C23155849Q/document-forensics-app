
import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Loader2,
  AlertCircle,
  Maximize2,
  Minimize2,
} from "lucide-react";

import type { HighlightedText } from "../forensicTypes";

type DocumentViewerProps = {
  documentText: string;
  highlightedText: HighlightedText | null;
  loading: boolean;
  error: string;
};

export default function DocumentViewer({
  documentText,
  highlightedText,
  loading,
  error,
}: DocumentViewerProps) {
  const viewerRef = useRef<HTMLElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const hasHighlight = Boolean(
    highlightedText?.highlighted?.trim()
  );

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

  return (
    <section
      ref={viewerRef}
      className={`flex min-h-0 flex-col overflow-hidden border border-white/10 bg-slate-900/70 ${
        isFullscreen
          ? "h-screen w-screen rounded-none"
          : "h-[700px] rounded-2xl"
      }`}
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-slate-900/95 p-5">

        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-indigo-500/10 p-2">
            <FileText
              size={19}
              className="text-indigo-400"
            />
          </div>

          <div>
            <h2 className="font-semibold text-white">
              Document reconstruction
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Recorded document content at the selected event
            </p>
          </div>
        </div>

        {/* Fullscreen button */}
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
          className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-indigo-400/30 hover:bg-indigo-500/10 hover:text-white"
        >
          {isFullscreen ? (
            <>
              <Minimize2 size={16} />
              <span className="hidden sm:inline">
                Exit Full Screen
              </span>
            </>
          ) : (
            <>
              <Maximize2 size={16} />
              <span className="hidden sm:inline">
                Full Screen
              </span>
            </>
          )}
        </button>
      </div>

      {/* Highlight legend */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            Large inserted text
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Selected activity
          </div>
        </div>

        {hasHighlight && (
          <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-400">
            INSERTION HIGHLIGHTED
          </span>
        )}
      </div>

      {/* Scrollable document area */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8"
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: "#475569 transparent",
        }}
      >
        {loading ? (
          <div className="flex h-full min-h-[300px] items-center justify-center gap-3 text-sm text-slate-400">
            <Loader2 size={18} className="animate-spin" />
            Reconstructing document...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-300">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} />
              Reconstruction error
            </div>

            <p className="mt-2">{error}</p>
          </div>
        ) : !documentText ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
            <FileText size={32} className="text-slate-700" />

            <p className="mt-3 text-sm text-slate-400">
              No document snapshot is available.
            </p>

            <p className="mt-1 text-xs text-slate-600">
              A recorded snapshot may not exist for this event.
            </p>
          </div>
        ) : (
          <div
            className={`mx-auto rounded-xl bg-white text-slate-800 shadow-xl ${
              isFullscreen
                ? "min-h-full max-w-5xl px-8 py-10 sm:px-16 sm:py-14"
                : "max-w-2xl p-6 sm:p-10"
            }`}
          >
            {/* Document heading */}
            <div className="mb-8 border-b border-slate-200 pb-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Reconstructed document
              </p>

              <p className="mt-2 text-[10px] text-slate-400">
                Document activity snapshot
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
              {hasHighlight ? (
                <>
                  {highlightedText!.before}

                  <mark
                    className="rounded-sm border-b-2 border-emerald-500 bg-emerald-200 px-1 py-0.5 font-medium text-emerald-950 shadow-sm"
                    title="Text recorded as an insertion event"
                  >
                    {highlightedText!.highlighted}
                  </mark>

                  {highlightedText!.after}
                </>
              ) : (
                documentText
              )}
            </div>

            {/* Highlight explanation */}
            {hasHighlight && (
              <div className="mt-10 border-t border-slate-200 pt-4">
                <p className="text-xs leading-relaxed text-slate-500">
                  <span className="font-semibold text-emerald-700">
                    Highlighted text:
                  </span>{" "}
                  This section corresponds to text recorded in the selected
                  insertion event. It is an activity indicator and does not
                  independently establish how the text was produced.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      {!loading && !error && documentText && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-slate-900/95 px-5 py-3">
          <span className="text-xs text-slate-500">
            {hasHighlight
              ? "Insertion evidence highlighted"
              : "No matching insertion in this snapshot"}
          </span>

          <span className="text-xs text-slate-600">
            {isFullscreen
              ? "Press Esc to exit fullscreen"
              : "Scroll to read document"}
          </span>
        </div>
      )}
    </section>
  );
}
