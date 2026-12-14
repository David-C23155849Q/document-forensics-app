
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

export default function DocumentPlayback({
  submissionId,
}: DocumentPlaybackProps) {
  const [frames, setFrames] = useState<ReplayFrame[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  // Load replay frames from the backend.
  useEffect(() => {
    let cancelled = false;

    async function loadPlayback() {
      setLoading(true);
      setError("");
      setPlaying(false);

      try {
        const response = await Api.replay(submissionId, 2);

        if (cancelled) return;

        const sortedFrames = [...response].sort(
          (a, b) =>
            new Date(a.timestamp).getTime() -
            new Date(b.timestamp).getTime()
        );

        setFrames(sortedFrames);
        setCurrentIndex(0);
      } catch (err) {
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

    loadPlayback();

    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  // Automatically advance frames during playback.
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

  function formatTimestamp(timestamp: string) {
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return "Unknown time";
    }

    return date.toLocaleString();
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900/70 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 p-5">
        <div>
          <div className="flex items-center gap-2">
            <Clock size={19} className="text-indigo-400" />

            <h2 className="text-lg font-semibold text-white">
              Document Playback
            </h2>
          </div>

          <p className="mt-1 text-sm text-slate-400">
            Replay the reconstructed document history.
          </p>
        </div>

        {!loading && !error && (
          <span className="rounded-full border border-indigo-400/20 bg-indigo-400/10 px-3 py-1 text-xs font-medium text-indigo-300">
            {frames.length} recorded states
          </span>
        )}
      </div>

      <div className="p-5">
        {/* Loading */}
        {loading && (
          <div className="flex min-h-48 items-center justify-center gap-3 text-slate-400">
            <Loader2
              size={22}
              className="animate-spin text-indigo-400"
            />
            Loading document playback...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-5">
            <div className="flex items-center gap-2 text-rose-400">
              <AlertCircle size={19} />
              <span className="font-medium">
                Playback unavailable
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-400">
              {error}
            </p>
          </div>
        )}

        {/* Empty recording */}
        {!loading && !error && frames.length === 0 && (
          <div className="py-12 text-center">
            <FileText
              size={34}
              className="mx-auto text-slate-600"
            />

            <p className="mt-3 font-medium text-white">
              No playback data available
            </p>

            <p className="mt-1 text-sm text-slate-400">
              This submission has no reconstructable document
              states for playback.
            </p>
          </div>
        )}

        {/* Playback interface */}
        {!loading && !error && currentFrame && (
          <div className="space-y-5">
            {/* Current state information */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                <p className="text-xs text-slate-400">
                  Current word count
                </p>

                <p className="mt-1 text-xl font-bold text-white">
                  {currentFrame.word_count}
                </p>
              </div>

              <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-3">
                <p className="text-xs text-slate-400">
                  Characters
                </p>

                <p className="mt-1 text-xl font-bold text-white">
                  {currentFrame.character_count}
                </p>
              </div>

              <div className="col-span-2 rounded-xl border border-slate-700 bg-slate-800/60 p-3 sm:col-span-1">
                <p className="text-xs text-slate-400">
                  Document state
                </p>

                <p className="mt-1 text-xl font-bold text-white">
                  {currentIndex + 1} / {frames.length}
                </p>
              </div>
            </div>

            {/* Document display */}
            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 px-4 py-3">
                <div className="flex items-center gap-2">
                  <FileText
                    size={16}
                    className="text-indigo-400"
                  />

                  <span className="text-sm font-medium text-slate-200">
                    Reconstructed document
                  </span>
                </div>

                <span className="text-xs text-slate-500">
                  {currentFrame.snapshot_id
                    ? `Snapshot #${currentFrame.snapshot_id}`
                    : "Reconstructed state"}
                </span>
              </div>

              <div className="max-h-[500px] min-h-[220px] overflow-y-auto p-5">
                <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-200">
                  {currentFrame.content || (
                    <span className="italic text-slate-500">
                      This document state contains no recorded text.
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Timestamp */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {formatTimestamp(currentFrame.timestamp)}
              </span>

              <span>
                {currentFrame.snapshot_sequence != null
                  ? `Sequence ${currentFrame.snapshot_sequence}`
                  : "Snapshot sequence unavailable"}
              </span>
            </div>

            {/* Timeline slider */}
            <div className="space-y-2">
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
                className="w-full cursor-pointer accent-indigo-500 disabled:cursor-not-allowed"
              />

              <div className="flex justify-between text-xs text-slate-500">
                <span>Beginning</span>
                <span>{Math.round(progress)}% completed</span>
                <span>End</span>
              </div>
            </div>

            {/* Playback controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-700 bg-slate-800/50 p-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={restartPlayback}
                  disabled={frames.length === 0}
                  title="Restart"
                  className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-700 disabled:opacity-40"
                >
                  <RotateCcw size={18} />
                </button>

                <button
                  type="button"
                  onClick={previousFrame}
                  disabled={currentIndex === 0}
                  title="Previous frame"
                  className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-700 disabled:opacity-40"
                >
                  <SkipBack size={19} />
                </button>

                <button
                  type="button"
                  onClick={togglePlayback}
                  disabled={frames.length < 2}
                  title={playing ? "Pause" : "Play"}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-40"
                >
                  {playing ? (
                    <Pause size={18} />
                  ) : (
                    <Play size={18} />
                  )}

                  {playing ? "Pause" : "Play"}
                </button>

                <button
                  type="button"
                  onClick={nextFrame}
                  disabled={currentIndex >= frames.length - 1}
                  title="Next frame"
                  className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-700 disabled:opacity-40"
                >
                  <SkipForward size={19} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="playback-speed"
                  className="text-xs text-slate-400"
                >
                  Speed
                </label>

                <select
                  id="playback-speed"
                  value={speed}
                  onChange={(event) =>
                    setSpeed(Number(event.target.value))
                  }
                  className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-indigo-400"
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
