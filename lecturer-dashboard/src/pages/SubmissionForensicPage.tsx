
import { useMemo, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { useParams } from "react-router-dom";

import DashboardLayout from "../components/DashboardLayout";

import { useForensicData } from "./submission-forensic/hooks/useForensicData";
import { useDocumentReconstruction } from "./submission-forensic/hooks/useDocumentReconstruction";

import ForensicHeader from "./submission-forensic/components/ForensicHeader";
import ForensicStats from "./submission-forensic/components/ForensicStats";
import ForensicDisclaimer from "./submission-forensic/components/ForensicDisclaimer";

import InvestigationWorkspace from "./submission-forensic/sections/InvestigationWorkspace";

import type {
  ChartPoint,
  HighlightedText,
} from "./submission-forensic/forensicTypes";

import {
  eventLabel,
  formatTime,
  getTotalWords,
  findInsertedText,
} from "./submission-forensic/forensicUtils";

import type { EventFilter } from "./submission-forensic/components/ActivityTimeline";

export default function SubmissionForensicPage() {
  const { id } = useParams<{ id: string }>();

  // --------------------------------------------------
  // Investigation data
  // --------------------------------------------------

  const {
    submission,
    events,
    analytics,
    loading,
    error,
    selectedEvent,
    setSelectedEvent,
  } = useForensicData(id);

  // --------------------------------------------------
  // Document reconstruction
  // --------------------------------------------------

  const {
    documentText,
    documentLoading,
    documentError,
  } = useDocumentReconstruction(
    id,
    submission,
    selectedEvent
  );

  // --------------------------------------------------
  // Timeline controls
  // --------------------------------------------------

  const [eventFilter, setEventFilter] =
    useState<EventFilter>("all");

  const [searchQuery, setSearchQuery] = useState("");

  // --------------------------------------------------
  // Word-count trajectory
  // --------------------------------------------------

  const chartData = useMemo<ChartPoint[]>(() => {
    const trajectory =
      (analytics as any)?.word_count_trajectory ?? [];

    if (!Array.isArray(trajectory)) {
      return [];
    }

    return trajectory
      .map((point: any) => {
        const rawTimestamp =
          point.timestamp ??
          point.time ??
          point.created_at;

        const timestamp = new Date(rawTimestamp).getTime();

        const words = Number(
          point.words ??
          point.word_count ??
          point.count ??
          0
        );

        if (
          !Number.isFinite(timestamp) ||
          !Number.isFinite(words)
        ) {
          return null;
        }

        return {
          time: formatTime(
            new Date(timestamp).toISOString()
          ),
          timestamp,
          words,
        };
      })
      .filter(
        (point: ChartPoint | null): point is ChartPoint =>
          point !== null
      )
      .sort(
        (a: ChartPoint, b: ChartPoint) =>
          a.timestamp - b.timestamp
      );
  }, [analytics]);

  // --------------------------------------------------
  // Selected event highlighting
  // --------------------------------------------------

  const highlightedText = useMemo<HighlightedText | null>(() => {
    if (!selectedEvent || !documentText) {
      return null;
    }

    const eventType =
      selectedEvent.event_type?.toLowerCase() ?? "";

    const isInsertion =
      eventType.includes("insertion") ||
      eventType === "insert";

    if (!isInsertion) {
      return null;
    }

    const insertedText = selectedEvent.inserted_text;

    if (!insertedText?.trim()) {
      return null;
    }

    return findInsertedText(
      documentText,
      insertedText
    );
  }, [selectedEvent, documentText]);

  // --------------------------------------------------
  // Investigation statistics
  // --------------------------------------------------

  const statistics = useMemo(() => {
    const analyticsEvents = (analytics as any)?.events;
    const countsByType = analyticsEvents?.counts_by_type ?? {};

    const totalEvents =
      analyticsEvents?.total_events ?? events.length;

    const largeInsertions =
      countsByType.large_insertion ??
      events.filter(
        (event) =>
          event.event_type?.toLowerCase() === "large_insertion"
      ).length;

    const largeDeletions =
      countsByType.large_deletion ??
      events.filter(
        (event) =>
          event.event_type?.toLowerCase() === "large_deletion"
      ).length;

    const longestInactivitySeconds = Number(
      analyticsEvents?.longest_inactivity_seconds ?? 0
    );

    const longestInactivity = Math.round(
      longestInactivitySeconds / 60
    );

    const latestEventWithWordCount = [...events]
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() -
          new Date(a.timestamp).getTime()
      )
      .find(
        (event) =>
          event.new_word_count != null &&
          Number.isFinite(Number(event.new_word_count)) &&
          Number(event.new_word_count) > 0
      );

    const latestEventWordCount =
      latestEventWithWordCount
        ? Number(latestEventWithWordCount.new_word_count)
        : undefined;

    const latestTrajectoryWordCount =
      chartData.length > 0
        ? chartData[chartData.length - 1].words
        : undefined;

    const savedFinalWordCount =
      submission?.final_word_count != null &&
      Number.isFinite(Number(submission.final_word_count))
        ? Number(submission.final_word_count)
        : undefined;

    const totalWords = getTotalWords(
      submission?.status,
      savedFinalWordCount,
      latestEventWordCount,
      latestTrajectoryWordCount,
      documentText
    );

    const isFinalSubmission =
      submission?.status === "SUBMITTED" ||
      submission?.status === "LATE";

    const wordCountLabel = isFinalSubmission
      ? "Words in submitted document"
      : "Words in latest recorded document state";

    return {
      totalEvents,
      largeInsertions,
      largeDeletions,
      longestInactivity,
      totalWords,
      wordCountLabel,
    };
  }, [analytics, events, submission, chartData, documentText]);

  // --------------------------------------------------
  // Loading state
  // --------------------------------------------------

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex items-center gap-3 text-slate-400">
            <Loader2
              size={22}
              className="animate-spin text-indigo-400"
            />

            <span className="text-sm">
              Loading forensic investigation...
            </span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // --------------------------------------------------
  // Error state
  // --------------------------------------------------

  if (error || !submission) {
    return (
      <DashboardLayout>
        <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-rose-400/20 bg-rose-400/5 p-6">
          <div className="flex items-center gap-3">
            <AlertCircle
              size={22}
              className="text-rose-400"
            />

            <h2 className="font-semibold text-white">
              Investigation unavailable
            </h2>
          </div>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {error ||
              "The requested submission could not be found."}
          </p>
        </div>
      </DashboardLayout>
    );
  }

  // --------------------------------------------------
  // Main investigation page
  // --------------------------------------------------

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-[1800px] space-y-7 pb-10">

        <ForensicHeader
          studentName={
            submission.student_name || "Unknown Student"
          }
          assignmentTitle={
            submission.assignment_title || "Untitled Assignment"
          }
          status={submission.status}
        />

        <ForensicStats
          totalWords={statistics.totalWords}
          wordCountLabel={statistics.wordCountLabel}
          totalEvents={statistics.totalEvents}
          largeInsertions={statistics.largeInsertions}
          longestInactivity={statistics.longestInactivity}
        />

        <InvestigationWorkspace
          events={events}
          selectedEvent={selectedEvent}
          onSelectEvent={setSelectedEvent}
          eventFilter={eventFilter}
          onFilterChange={setEventFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          documentText={documentText}
          highlightedText={highlightedText}
          documentLoading={documentLoading}
          documentError={documentError}
          chartData={chartData}
          largeInsertions={statistics.largeInsertions}
          largeDeletions={statistics.largeDeletions}
          totalEvents={statistics.totalEvents}
          longestInactivity={statistics.longestInactivity}
        />

        <ForensicDisclaimer />

      </div>
    </DashboardLayout>
  );
}
