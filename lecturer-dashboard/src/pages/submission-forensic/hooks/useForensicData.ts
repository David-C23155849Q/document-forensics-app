
import { useEffect, useState } from "react";

import {
  Api,
  type AnalyticsResponse,
  type ForensicEventRow,
  type Submission,
} from "../../../lib/api";

import type { MLSignal } from "../forensicTypes";

type UseForensicDataResult = {
  submission: Submission | null;
  events: ForensicEventRow[];
  analytics: AnalyticsResponse | null;
  mlSignals: MLSignal[];
  loading: boolean;
  error: string;
  selectedEvent: ForensicEventRow | null;
  setSelectedEvent: (event: ForensicEventRow | null) => void;
};

export function useForensicData(
  submissionId: string | undefined
): UseForensicDataResult {
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [events, setEvents] = useState<ForensicEventRow[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [mlSignals, setMlSignals] = useState<MLSignal[]>([]);
  const [selectedEvent, setSelectedEvent] =
    useState<ForensicEventRow | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadForensicData() {
      const numericSubmissionId = Number(submissionId);

      if (
        !submissionId ||
        !Number.isInteger(numericSubmissionId) ||
        numericSubmissionId <= 0
      ) {
        setSubmission(null);
        setEvents([]);
        setAnalytics(null);
        setMlSignals([]);
        setSelectedEvent(null);
        setError("A valid submission ID is required.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const results = await Promise.allSettled([
          Api.submission(numericSubmissionId),
          Api.events(numericSubmissionId),
          Api.analytics(numericSubmissionId),
          Api.mlAnalysis(numericSubmissionId),
        ]);

        if (!active) return;

        const [
          submissionResult,
          eventsResult,
          analyticsResult,
          mlResult,
        ] = results;

        if (submissionResult.status === "fulfilled") {
          setSubmission(submissionResult.value);
        } else {
          throw new Error("Could not load the submission details.");
        }

        let loadedEvents: ForensicEventRow[] = [];

        if (eventsResult.status === "fulfilled") {
          loadedEvents = [...eventsResult.value].sort(
            (a, b) =>
              new Date(a.timestamp).getTime() -
              new Date(b.timestamp).getTime()
          );

          setEvents(loadedEvents);

          // Log large insertions for debugging purposes

        console.log(
          "DOCUSPHERE LARGE INSERTIONS:",
          JSON.stringify(
            loadedEvents.filter(
              (event) => event.event_type === "large_insertion"
            ),
            null,
            2
          )
        );

          const latestLargeInsertion = [...loadedEvents]
            .reverse()
            .find(
              (event) => event.event_type === "large_insertion"
            );

          setSelectedEvent(
            latestLargeInsertion ??
              loadedEvents[loadedEvents.length - 1] ??
              null
          );
        } else {
          setEvents([]);
          setSelectedEvent(null);
        }

        if (analyticsResult.status === "fulfilled") {
          setAnalytics(analyticsResult.value);
        } else {
          setAnalytics(null);
        }

        if (mlResult.status === "fulfilled") {
          const response = mlResult.value as any;

          const signals = Array.isArray(response)
            ? response
            : Array.isArray(response?.results)
              ? response.results
              : Array.isArray(response?.signals)
                ? response.signals
                : response?.data && Array.isArray(response.data)
                  ? response.data
                  : [];

          setMlSignals(signals);
        } else {
          setMlSignals([]);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while loading the investigation."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadForensicData();

    return () => {
      active = false;
    };
  }, [submissionId]);

  return {
    submission,
    events,
    analytics,
    mlSignals,
    loading,
    error,
    selectedEvent,
    setSelectedEvent,
  };
}
