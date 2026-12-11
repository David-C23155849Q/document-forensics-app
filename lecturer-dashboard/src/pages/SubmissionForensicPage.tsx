
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock3,
  Diamond,
  FileSearch,
  FileText,
  FileWarning,
  History,
  Loader2,
  Minus,
  Search,
  ShieldAlert,
  Square,
  Trash2,
  X,
  Zap,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useParams } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import {
  Api,
  AnalyticsResponse,
  ForensicEventRow,
  Submission,
} from "../lib/api";

// --------------------------------------------------
// TYPES & HELPERS
// --------------------------------------------------

type MLSignal = {
  type: string;
  severity: string;
  description: string;
};

const EVENT_CONFIG: Record<
  string,
  { color: string; bg: string; icon: typeof Diamond }
> = {
  insertion: {
    color: "text-sky-400",
    bg: "bg-sky-400/10",
    icon: Diamond,
  },
  large_insertion: {
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    icon: Square,
  },
  deletion: {
    color: "text-rose-400",
    bg: "bg-rose-400/10",
    icon: Circle,
  },
  large_deletion: {
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    icon: Trash2,
  },
  replacement: {
    color: "text-fuchsia-400",
    bg: "bg-fuchsia-400/10",
    icon: AlertTriangle,
  },
  idle_started: {
    color: "text-slate-400",
    bg: "bg-slate-400/10",
    icon: Clock3,
  },
};

function eventLabel(type: string) {
  return type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatTime(timestamp: string) {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "Unknown time";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(timestamp: string) {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return date.toLocaleString();
}

function severityStyle(severity: string) {
  switch (severity?.toLowerCase()) {
    case "high":
    case "critical":
      return "text-rose-400 bg-rose-400/10 border-rose-400/20";

    case "medium":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";

    default:
      return "text-sky-400 bg-sky-400/10 border-sky-400/20";
  }
}

function formatConfidence(value: unknown) {
  if (typeof value !== "number") {
    return value == null ? "—" : String(value);
  }

  return `${(value <= 1 ? value * 100 : value).toFixed(1)}%`;
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function SubmissionForensicPage() {
  const { id } = useParams();
  const submissionId = Number(id);

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [events, setEvents] = useState<ForensicEventRow[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [selectedEvent, setSelectedEvent] =
    useState<ForensicEventRow | null>(null);

  const [documentText, setDocumentText] = useState("");
  const [mlSignals, setMlSignals] = useState<MLSignal[]>([]);

  const [loading, setLoading] = useState(true);
  const [documentLoading, setDocumentLoading] = useState(false);
  const [error, setError] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // --------------------------------------------------
  // DATA LOADING
  // --------------------------------------------------

  useEffect(() => {
    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      setError("Invalid submission ID.");
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);
    setError("");
    setSubmission(null);
    setEvents([]);
    setAnalytics(null);
    setSelectedEvent(null);
    setDocumentText("");
    setMlSignals([]);

    async function loadData() {
      const results = await Promise.allSettled([
        Api.submission(submissionId),
        Api.events(submissionId),
        Api.analytics(submissionId),
        Api.mlAnalysis(submissionId),
      ]);

      if (!active) return;

      const [submissionResult, eventsResult, analyticsResult, mlResult] =
        results;

      if (submissionResult.status === "fulfilled") {
        setSubmission(submissionResult.value);
      } else {
        setError("Unable to load this submission. Please try again.");
      }

      if (eventsResult.status === "fulfilled") {
        const rows = eventsResult.value;
        setEvents(rows);

        const firstLarge = rows.find(
          (event) => event.event_type === "large_insertion"
        );

        const selected =
          firstLarge || rows[rows.length - 1] || null;

        setSelectedEvent(selected);

        // When there are no events, display the latest document state.
        if (!selected) {
          Api.documentState(submissionId)
            .then((data) => {
              if (active) setDocumentText(data.content || "");
            })
            .catch(() => {
              if (active) setDocumentText("");
            });
        }
      }

      if (analyticsResult.status === "fulfilled") {
        setAnalytics(analyticsResult.value);
      }

      if (mlResult.status === "fulfilled") {
        const data = mlResult.value as any;

        const latest = Array.isArray(data)
          ? data[0]
          : data?.results?.[0];

        setMlSignals(latest?.signals || []);
      }

      setLoading(false);
    }

    loadData();

    return () => {
      active = false;
    };
  }, [submissionId]);

  // --------------------------------------------------
  // DOCUMENT RECONSTRUCTION
  // --------------------------------------------------

  useEffect(() => {
    if (!submissionId || !selectedEvent) return;

    let active = true;

    setDocumentLoading(true);

    Api.documentState(submissionId, selectedEvent.timestamp)
      .then((data) => {
        if (active) {
          setDocumentText(data.content || "");
        }
      })
      .catch(() => {
        if (active) {
          setDocumentText("");
        }
      })
      .finally(() => {
        if (active) setDocumentLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedEvent, submissionId]);

  // --------------------------------------------------
  // FILTERING
  // --------------------------------------------------

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesFilter =
        eventFilter === "all" ||
        event.event_type === eventFilter;

      const matchesSearch =
        eventLabel(event.event_type)
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [events, eventFilter, searchQuery]);

  // --------------------------------------------------
  // CHART DATA
  // --------------------------------------------------

  const chartData = useMemo(
    () =>
      (analytics?.word_count_trajectory || [])
        .map((point) => ({
          time: formatTime(point.timestamp),
          timestamp: new Date(point.timestamp).getTime(),
          words: point.word_count,
        }))
        .sort((a, b) => a.timestamp - b.timestamp),
    [analytics]
  );

  // --------------------------------------------------
  // DOCUMENT HIGHLIGHTING
  // --------------------------------------------------

  const highlightedText = useMemo(() => {
    if (!selectedEvent?.inserted_text || !documentText) return null;

    const inserted = selectedEvent.inserted_text;
    const idx = documentText.indexOf(inserted);

    if (idx === -1) return null;

    return {
      before: documentText.slice(0, idx),
      highlighted: inserted,
      after: documentText.slice(idx + inserted.length),
    };
  }, [documentText, selectedEvent]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const totalEvents = analytics?.events.total_events ?? events.length;

  const largeInsertions =
    analytics?.events.counts_by_type?.large_insertion ?? 0;

  const longestInactivity = Math.round(
    (analytics?.events.longest_inactivity_seconds ?? 0) / 60
  );

  const totalWords = submission?.final_word_count ?? 0;

  // --------------------------------------------------
  // LOADING / ERROR
  // --------------------------------------------------

  if (loading) {
    return (
      <DashboardLayout title="Forensic Investigation">
        <div className="min-h-[65vh] flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          <p className="text-sm text-slate-400">
            Loading forensic investigation...
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Forensic Investigation">
        <div className="max-w-xl mx-auto mt-20 bg-slate-900 border border-rose-500/20 rounded-2xl p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-white">
            Investigation unavailable
          </h2>
          <p className="text-sm text-slate-400 mt-2">{error}</p>
        </div>
      </DashboardLayout>
    );
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <DashboardLayout
      title="Forensic Investigation"
    >
      <div className="max-w-[1700px] mx-auto space-y-6 pb-8">

        {/* HEADER */}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-indigo-400 mb-2">
              <ShieldAlert className="w-4 h-4" />
              WORD FORENSICS / INVESTIGATION
            </div>

            <h1 className="text-2xl font-bold text-white tracking-tight">
              {submission?.student_name || "Unknown Student"}
            </h1>

            <p className="text-sm text-slate-400 mt-1">
              {submission?.assignment_title || "Untitled Assignment"}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            Document activity analysis
            <span className="w-2 h-2 rounded-full bg-emerald-400 ml-1" />
          </div>
        </div>

        {/* STATISTICS */}

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">

          <StatCard
            label="Final word count"
            value={totalWords.toLocaleString()}
            icon={FileText}
            description="Words in submitted document"
            color="text-indigo-400"
          />

          <StatCard
            label="Recorded events"
            value={totalEvents.toLocaleString()}
            icon={Activity}
            description="Captured editing activities"
            color="text-sky-400"
          />

          <StatCard
            label="Large insertions"
            value={largeInsertions.toLocaleString()}
            icon={ArrowUpRight}
            description="Substantial text additions"
            color="text-amber-400"
          />

          <StatCard
            label="Longest inactivity"
            value={`${longestInactivity} min`}
            icon={Clock3}
            description="Longest recorded idle period"
            color="text-rose-400"
          />

        </div>

        {/* MAIN INVESTIGATION WORKSPACE */}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

          {/* EVENT TIMELINE */}

          <section className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

            <div className="p-4 border-b border-slate-800">
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Activity Timeline
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {events.length} recorded events
                  </p>
                </div>

                <History className="w-4 h-4 text-slate-500" />
              </div>

              {/* SEARCH */}

              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />

                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>

              {/* FILTER */}

              <div className="flex gap-1.5 mt-3 flex-wrap">
                {[
                  { label: "All", value: "all" },
                  { label: "Insertions", value: "insertion" },
                  { label: "Large", value: "large_insertion" },
                  { label: "Deletions", value: "deletion" },
                ].map((filter) => (
                  <button
                    key={filter.value}
                    onClick={() => setEventFilter(filter.value)}
                    className={`px-2.5 py-1.5 rounded-md text-[10px] font-medium transition ${
                      eventFilter === filter.value
                        ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                        : "bg-slate-800 text-slate-400 border border-transparent hover:text-white"
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {/* EVENTS */}

            <div className="p-3 max-h-[650px] overflow-y-auto">
              {filteredEvents.length === 0 ? (
                <div className="text-center py-12">
                  <FileSearch className="w-8 h-8 text-slate-700 mx-auto mb-3" />
                  <p className="text-xs text-slate-500">
                    No matching events found.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredEvents.map((event) => {
                    const config =
                      EVENT_CONFIG[event.event_type] || {
                        color: "text-slate-400",
                        bg: "bg-slate-800",
                        icon: Circle,
                      };

                    const Icon = config.icon;

                    const selected = selectedEvent?.id === event.id;

                    return (
                      <button
                        key={event.id}
                        onClick={() => setSelectedEvent(event)}
                        className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition border ${
                          selected
                            ? "bg-indigo-500/10 border-indigo-500/30"
                            : "border-transparent hover:bg-slate-800/70"
                        }`}
                      >
                        <div className={`p-2 rounded-lg shrink-0 ${config.bg}`}>
                          <Icon className={`w-3.5 h-3.5 ${config.color}`} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-medium truncate ${
                              selected ? "text-indigo-300" : "text-slate-200"
                            }`}>
                              {eventLabel(event.event_type)}
                            </span>

                            {selected && (
                              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full shrink-0" />
                            )}
                          </div>

                          <div className="flex justify-between items-center mt-1">
                            <span className="text-[10px] text-slate-500">
                              {formatTime(event.timestamp)}
                            </span>

                            <span className="text-[10px] text-slate-500">
                              {event.words_affected ?? 0} words
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* DOCUMENT VIEWER */}

          <section className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <h2 className="text-sm font-semibold text-white">
                    Document Reconstruction
                  </h2>
                </div>

                <p className="text-xs text-slate-500 mt-1">
                  {selectedEvent
                    ? `Document state at ${formatTime(selectedEvent.timestamp)}`
                    : "Latest available document state"}
                </p>
              </div>

              {selectedEvent && (
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                  title="Clear event selection"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>

            <div className="bg-slate-950/60 border-b border-slate-800 px-4 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Document snapshot
              </div>

              <span className="text-[10px] text-slate-500">
                {documentText.split(/\s+/).filter(Boolean).length.toLocaleString()} words
              </span>
            </div>

            <div className="relative min-h-[500px] max-h-[650px] overflow-y-auto p-6 md:p-8">

              {documentLoading ? (
                <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
                  <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  <p className="text-xs text-slate-500">
                    Reconstructing document state...
                  </p>
                </div>
              ) : documentText ? (
                <article className="max-w-none text-sm text-slate-300 leading-8 whitespace-pre-wrap break-words font-serif">
                  {highlightedText ? (
                    <>
                      {highlightedText.before}
                      <mark className="bg-amber-400/20 text-amber-200 border-b-2 border-amber-400 rounded-sm px-0.5">
                        {highlightedText.highlighted}
                      </mark>
                      {highlightedText.after}
                    </>
                  ) : (
                    documentText
                  )}
                </article>
              ) : (
                <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
                  <FileText className="w-10 h-10 text-slate-700 mb-3" />
                  <p className="text-sm text-slate-400">
                    No document snapshot available
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    There is no recorded content for this point in the timeline.
                  </p>
                </div>
              )}
            </div>

            {/* HIGHLIGHT LEGEND */}

            <div className="border-t border-slate-800 p-3 flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="w-3 h-3 bg-amber-400/30 border-b-2 border-amber-400 rounded-sm" />
                Selected insertion
              </span>

              <span className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="w-3 h-3 bg-slate-700 rounded-sm" />
                Existing document content
              </span>
            </div>
          </section>

          {/* EVENT DETAILS */}

          <section className="lg:col-span-3 space-y-4">

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

              <div className="p-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm font-semibold text-white">
                    Event Inspection
                  </h2>
                </div>
              </div>

              <div className="p-4">
                {selectedEvent ? (
                  <div className="space-y-4">

                    <div className="flex items-center gap-3">
                      {(() => {
                        const config =
                          EVENT_CONFIG[selectedEvent.event_type] || {
                            color: "text-slate-400",
                            bg: "bg-slate-800",
                            icon: Circle,
                          };

                        const Icon = config.icon;

                        return (
                          <div className={`p-3 rounded-xl ${config.bg}`}>
                            <Icon className={`w-5 h-5 ${config.color}`} />
                          </div>
                        );
                      })()}

                      <div>
                        <p className="text-sm font-semibold text-white">
                          {eventLabel(selectedEvent.event_type)}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Event #{selectedEvent.id}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">

                      <DetailRow
                        label="Timestamp"
                        value={formatDate(selectedEvent.timestamp)}
                      />

                      <DetailRow
                        label="Words affected"
                        value={selectedEvent.words_affected ?? "—"}
                      />

                      <DetailRow
                        label="Characters"
                        value={selectedEvent.characters_affected ?? "—"}
                      />

                      <DetailRow
                        label="Classification confidence"
                        value={formatConfidence(
                          selectedEvent.classification_confidence
                        )}
                      />

                    </div>

                    <div className="border-t border-slate-800 pt-3">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">
                        Interpretation
                      </p>

                      <p className="text-xs text-slate-400 leading-relaxed">
                        This event describes a recorded document modification.
                        Its classification confidence indicates how certain
                        the system is about the event type, not the student's
                        intent.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileSearch className="w-8 h-8 text-slate-700 mx-auto mb-3" />
                    <p className="text-xs text-slate-500">
                      Select a timeline event to inspect its details.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* ML SIGNALS */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

              <div className="p-4 border-b border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <h2 className="text-sm font-semibold text-white">
                      Forensic Indicators
                    </h2>
                  </div>

                  <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded-md">
                    {mlSignals.length} signals
                  </span>
                </div>

                <p className="text-[10px] text-slate-500 mt-1">
                  Machine-generated observations
                </p>
              </div>

              <div className="p-3 space-y-2 max-h-[400px] overflow-y-auto">

                {mlSignals.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="w-7 h-7 text-slate-600 mx-auto mb-2" />
                    <p className="text-xs text-slate-500">
                      No forensic indicators available.
                    </p>
                  </div>
                ) : (
                  mlSignals.map((signal, index) => (
                    <div
                      key={`${signal.type}-${index}`}
                      className="bg-slate-950/70 border border-slate-800 rounded-xl p-3"
                    >
                      <div className="flex justify-between items-start gap-2">

                        <p className="text-xs font-medium text-slate-200">
                          {eventLabel(signal.type)}
                        </p>

                        <span
                          className={`text-[9px] uppercase px-2 py-1 rounded-md border shrink-0 ${severityStyle(
                            signal.severity
                          )}`}
                        >
                          {signal.severity}
                        </span>

                      </div>

                      <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                        {signal.description}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>

        {/* WORD COUNT ANALYTICS */}

        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-semibold text-white">
                  Document Growth Analysis
                </h2>
              </div>

              <p className="text-xs text-slate-500 mt-1">
                Changes in document word count over the recorded session
              </p>
            </div>

            <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-lg px-3 py-2">
              Word trajectory
            </span>
          </div>

          <div className="p-4 md:p-6">

            {chartData.length === 0 ? (
              <div className="h-[220px] flex flex-col items-center justify-center">
                <Activity className="w-8 h-8 text-slate-700 mb-3" />
                <p className="text-sm text-slate-400">
                  No word count history available
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Trajectory data will appear when document snapshots are recorded.
                </p>
              </div>
            ) : (
              <>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 10, right: 15, left: -15, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#1e293b"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="time"
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                      />

                      <YAxis
                        stroke="#64748b"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                        allowDecimals={false}
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#0f172a",
                          border: "1px solid #334155",
                          borderRadius: "10px",
                          fontSize: 12,
                        }}
                        labelStyle={{ color: "#94a3b8" }}
                        formatter={(value) => [
                          `${value} words`,
                          "Document size",
                        ]}
                      />

                      <Line
                        type="monotone"
                        dataKey="words"
                        stroke="#818cf8"
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{
                          r: 5,
                          fill: "#818cf8",
                          stroke: "#0f172a",
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center gap-2 mt-3">
                  <span className="w-2 h-2 rounded-full bg-indigo-400" />
                  <span className="text-[10px] text-slate-500">
                    Recorded document word count
                  </span>
                </div>
              </>
            )}
          </div>
        </section>

        {/* FORENSIC DISCLAIMER */}

        <div className="flex items-start gap-3 bg-amber-400/5 border border-amber-400/10 rounded-xl p-4">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />

          <div>
            <p className="text-xs font-medium text-amber-300">
              Forensic interpretation notice
            </p>

            <p className="text-xs text-slate-400 leading-relaxed mt-1">
              WordForensics analyses recorded document-production activity
              and system-generated indicators. Large insertions, unusual
              editing patterns, inactivity, and other anomalies are not
              independently proof of AI-generated content or academic
              misconduct. Findings should be reviewed alongside the
              assignment, student explanations, and other available evidence.
            </p>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function StatCard({
  label,
  value,
  icon: Icon,
  description,
  color,
}: {
  label: string;
  value: string | number;
  icon: typeof Activity;
  description: string;
  color: string;
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 hover:border-slate-700 transition">
      <div className="flex justify-between items-start">
        <p className="text-xs text-slate-400">{label}</p>

        <div className={`p-2 rounded-lg bg-slate-800 ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <p className="text-2xl font-bold text-white mt-3 tracking-tight">
        {value}
      </p>

      <p className="text-[10px] text-slate-500 mt-1">
        {description}
      </p>
    </div>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wide text-slate-500">
        {label}
      </span>

      <span className="text-xs text-slate-200 break-words">
        {value}
      </span>
    </div>
  );
}
