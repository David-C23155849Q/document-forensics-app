
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Clock,
  FileText,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";

import {
  Api,
  getApiError,
  type ReplayFrame,
} from "../../../lib/api";

type DocumentPlaybackProps = {
  submissionId: number;
};

function formatTimestamp(timestamp: string) {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return date.toLocaleString();
}

function PlaybackStat({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p className="mt-1.5 truncate text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
    </div>
  );
}

export default function DocumentPlayback({
  submissionId,
}: DocumentPlaybackProps) {
  const [frames, setFrames] = useState<ReplayFrame[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    let cancelled = false;

    async function loadPlayback() {
      setLoading(true);
      setError("");
      setPlaying(false);
      setFrames([]);
      setCurrentIndex(0);

      try {
        const response = await Api.replay(submissionId, 2);

        if (cancelled) return;

        const sortedFrames = [...response].sort(
          (a, b) =>
            new Date(a.timestamp).getTime() -
            new Date(b.timestamp).getTime()
        );

        setFrames(sortedFrames);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getApiError(err));
          setFrames([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadPlayback();

    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  useEffect(() => {
    if (!playing || frames.length === 0) return;

    if (currentIndex >= frames.length - 1) {
      setPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setCurrentIndex((previous) =>
        Math.min(previous + 1, frames.length - 1)
      );
    }, 1000 / speed);

    return () => window.clearTimeout(timer);
  }, [playing, currentIndex, frames.length, speed]);

  const currentFrame = frames[currentIndex];

  const progress =
    frames.length > 1
      ? (currentIndex / (frames.length - 1)) * 100
      : 0;

  function togglePlayback() {
    if (frames.length < 2) return;

    if (currentIndex >= frames.length - 1) {
      setCurrentIndex(0);
    }

    setPlaying((previous) => !previous);
  }

  function restartPlayback() {
    setPlaying(false);
    setCurrentIndex(0);
  }

  function previousFrame() {
    setPlaying(false);
    setCurrentIndex((previous) => Math.max(0, previous - 1));
  }

  function nextFrame() {
    setPlaying(false);
    setCurrentIndex((previous) =>
      Math.min(previous + 1, frames.length - 1)
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Clock size={18} />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Document Playback
            </h2>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Reconstruct the document's recorded editing history.
            </p>
          </div>
        </div>

        {!loading && !error && (
          <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            {frames.length} recorded states
          </span>
        )}
      </div>

      <div className="p-4">
        {/* Loading */}
        {loading && (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2
              size={25}
              className="animate-spin text-indigo-500"
            />

            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Loading document playback
            </p>

            <p className="text-xs text-slate-500">
              Retrieving recorded document states...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 dark:border-rose-500/20 dark:bg-rose-500/5">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle size={17} />
              Playback unavailable
            </div>

            <p className="mt-2 text-sm text-rose-700/80 dark:text-rose-300/70">
              {error}
            </p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && frames.length === 0 && (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-5 text-center dark:border-slate-800">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
              <FileText
                size={23}
                className="text-slate-400"
              />
            </div>

            <p className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
              No playback data available
            </p>

            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              This submission has no reconstructable document states
              available for playback.
            </p>
          </div>
        )}

        {/* Playback interface */}
        {!loading && !error && currentFrame && (
          <div className="space-y-4">
            {/* Statistics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <PlaybackStat
                label="Word count"
                value={currentFrame.word_count}
              />

              <PlaybackStat
                label="Characters"
                value={currentFrame.character_count}
              />

              <div className="col-span-2 sm:col-span-1">
                <PlaybackStat
                  label="Document state"
                  value={`${currentIndex + 1} / ${frames.length}`}
                />
              </div>
            </div>

            {/* Document viewer */}
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center gap-2">
                  <FileText
                    size={16}
                    className="text-indigo-500"
                  />

                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Reconstructed document
                  </span>
                </div>

                <span className="text-[11px] text-slate-500">
                  {currentFrame.snapshot_id
                    ? `Snapshot #${currentFrame.snapshot_id}`
                    : "Reconstructed state"}
                </span>
              </div>

              <div className="max-h-[500px] min-h-[260px] overflow-y-auto bg-white p-5 dark:bg-slate-950/50 sm:p-7">
                <div className="mx-auto max-w-3xl whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">
                  {currentFrame.content || (
                    <span className="italic text-slate-400">
                      This document state contains no recorded text.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Timestamp */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <Clock size={13} />
                {formatTimestamp(currentFrame.timestamp)}
              </span>

              <span>
                {currentFrame.snapshot_sequence != null
                  ? `Sequence ${currentFrame.snapshot_sequence}`
                  : "Sequence unavailable"}
              </span>
            </div>

            {/* Timeline */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/30">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Playback timeline
                </span>

                <span className="text-xs font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                  {Math.round(progress)}%
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(frames.length - 1, 0)}
                value={currentIndex}
                onChange={(event) => {
                  setPlaying(false);
                  setCurrentIndex(Number(event.target.value));
                }}
                disabled={frames.length < 2}
                aria-label="Document playback position"
                className="h-2 w-full cursor-pointer appearance-none rounded-full accent-indigo-600 disabled:cursor-not-allowed"
              />

              <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                <span>Beginning</span>
                <span>
                  State {currentIndex + 1} of {frames.length}
                </span>
                <span>End</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-800/30">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={restartPlayback}
                  disabled={frames.length === 0}
                  title="Restart"
                  aria-label="Restart playback"
                  className="rounded-lg p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  <RotateCcw size={17} />
                </button>

                <button
                  type="button"
                  onClick={previousFrame}
                  disabled={currentIndex === 0}
                  title="Previous frame"
                  aria-label="Previous frame"
                  className="rounded-lg p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  <SkipBack size={18} />
                </button>

                <button
                  type="button"
                  onClick={togglePlayback}
                  disabled={frames.length < 2}
                  title={playing ? "Pause" : "Play"}
                  className="inline-flex min-w-28 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {playing ? (
                    <Pause size={16} />
                  ) : (
                    <Play size={16} />
                  )}

                  {playing ? "Pause" : "Play"}
                </button>

                <button
                  type="button"
                  onClick={nextFrame}
                  disabled={currentIndex >= frames.length - 1}
                  title="Next frame"
                  aria-label="Next frame"
                  className="rounded-lg p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  <SkipForward size={18} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="playback-speed"
                  className="text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  Speed
                </label>

                <select
                  id="playback-speed"
                  value={speed}
                  onChange={(event) =>
                    setSpeed(Number(event.target.value))
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1x</option>
                  <option value={2}>2x</option>
                  <option value={4}>4x</option>
                </select>
              </div>
            </div>

            {currentIndex === frames.length - 1 && !playing && (
              <p className="text-center text-xs text-slate-500">
                End of available playback states.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
