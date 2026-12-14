
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  FileSearch,
  FileText,
  Hash,
  Info,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  ChevronRight,
  MessageSquare,
} from "lucide-react";

import { Api, getApiError } from "../../../lib/api";

import TraceChatPanel from "./TraceChatPanel";

import type {
  TraceAnalysisReport,
  TraceFinding,
  TraceEvidenceEvent,
  TraceFinalDocumentEvidence,
} from "../../../lib/api";

type InvestigationTab =
  | "overview"
  | "document"
  | "activity"
  | "ai"
  | "chat";

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString();
}

function formatNumber(value?: number | null) {
  return value == null ? "—" : value.toLocaleString();
}

function severityClasses(severity: string) {
  switch (severity.toLowerCase()) {
    case "high":
      return "border-red-400/20 bg-red-400/10 text-red-300";
    case "medium":
      return "border-amber-400/20 bg-amber-400/10 text-amber-300";
    case "low":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    default:
      return "border-slate-700 bg-slate-800 text-slate-300";
  }
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2">
        <Icon size={17} className="text-indigo-400" />
        <h3 className="font-semibold text-white">{title}</h3>
      </div>
      {description && (
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  accent = "indigo",
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon: React.ElementType;
  accent?: "indigo" | "red" | "amber" | "emerald";
}) {
  const accents = {
    indigo: "text-indigo-400 bg-indigo-500/10",
    red: "text-red-400 bg-red-500/10",
    amber: "text-amber-400 bg-amber-500/10",
    emerald: "text-emerald-400 bg-emerald-500/10",
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <div className={`rounded-lg p-2 ${accents[accent]}`}>
          <Icon size={16} />
        </div>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-white">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </div>
  );
}

function VerificationStatus({
  matches,
  label,
}: {
  matches?: boolean;
  label: string;
}) {
  if (matches === true) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
        <CheckCircle2 size={14} />
        {label} matches
      </span>
    );
  }

  if (matches === false) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
        <AlertTriangle size={14} />
        {label} differs
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
      <Info size={14} />
      Not verified
    </span>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition ${
        active
          ? "border-indigo-400 text-indigo-300"
          : "border-transparent text-slate-400 hover:text-white"
      }`}
    >
      <Icon size={16} />
      {label}
      {count !== undefined && (
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            active
              ? "bg-indigo-500/15 text-indigo-300"
              : "bg-slate-800 text-slate-400"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function FinalDocumentEvidenceCard({
  document,
}: {
  document: TraceFinalDocumentEvidence;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const snapshot = document.snapshot;
  const statistics = document.document_statistics;

  const copyHash = async () => {
    if (!snapshot?.content_hash) return;

    setCopied(false);
    setCopyError("");

    try {
      await navigator.clipboard.writeText(snapshot.content_hash);
      setCopied(true);
    } catch {
      setCopyError("Copy failed. Select and copy the hash manually.");
    }
  };

  return (
    <div className="space-y-4">
      {!document.available ? (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle size={17} />
            <span className="text-sm font-medium">Snapshot unavailable</span>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            {document.message ||
              "A complete final document snapshot could not be retrieved."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Calculated words"
              value={formatNumber(statistics?.calculated_word_count)}
              detail="Retrieved document content"
              icon={FileText}
            />
            <StatCard
              label="Characters"
              value={formatNumber(statistics?.calculated_character_count)}
              detail="Including spaces and punctuation"
              icon={Hash}
            />
            <StatCard
              label="Snapshot"
              value={`#${snapshot?.snapshot_id ?? "—"}`}
              detail={`Sequence ${formatNumber(snapshot?.sequence_number)}`}
              icon={Database}
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white">
                  Stored count verification
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Comparing retrieved content against recorded counts.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <VerificationStatus
                  matches={statistics?.word_count_matches_submission}
                  label="Words"
                />
                <VerificationStatus
                  matches={statistics?.character_count_matches_submission}
                  label="Characters"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-950/70 p-3">
                <p className="text-xs text-slate-500">Word count</p>
                <p className="mt-1 text-sm text-slate-200">
                  Snapshot: {formatNumber(statistics?.snapshot_word_count)}
                </p>
                <p className="text-sm text-slate-200">
                  Submission: {formatNumber(statistics?.submission_word_count)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-950/70 p-3">
                <p className="text-xs text-slate-500">Character count</p>
                <p className="mt-1 text-sm text-slate-200">
                  Snapshot: {formatNumber(statistics?.snapshot_character_count)}
                </p>
                <p className="text-sm text-slate-200">
                  Submission: {formatNumber(statistics?.submission_character_count)}
                </p>
              </div>
            </div>
          </div>

          <details className="group rounded-xl border border-slate-800 bg-slate-900/50">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-medium text-white">
                  Retrieved document content
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {document.excerpt_truncated
                    ? "Excerpt is truncated"
                    : "Complete retrieved text"}
                </p>
              </div>
              <ChevronDown
                size={17}
                className="text-slate-400 transition group-open:rotate-180"
              />
            </summary>
            <div className="border-t border-slate-800 p-4">
              {document.document_excerpt ? (
                <pre className="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-4 font-sans text-sm leading-7 text-slate-300">
                  {document.document_excerpt}
                </pre>
              ) : (
                <p className="text-sm text-slate-500">
                  No document excerpt was returned.
                </p>
              )}
              {document.interpretation_note && (
                <p className="mt-3 flex gap-2 text-xs leading-5 text-slate-500">
                  <Info size={14} className="mt-0.5 shrink-0" />
                  {document.interpretation_note}
                </p>
              )}
            </div>
          </details>

          <details className="group rounded-xl border border-slate-800 bg-slate-900/50">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-medium text-white">
                  Snapshot provenance and integrity
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Metadata, timestamp and content hash
                </p>
              </div>
              <ChevronDown
                size={17}
                className="text-slate-400 transition group-open:rotate-180"
              />
            </summary>

            <div className="space-y-4 border-t border-slate-800 p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Evidence reference</p>
                  <p className="mt-1 font-mono text-sm text-white">
                    {document.evidence_id || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Document version</p>
                  <p className="mt-1 text-sm text-white">
                    {formatNumber(snapshot?.document_version)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Snapshot timestamp</p>
                  <p className="mt-1 text-sm text-white">
                    {formatDate(snapshot?.timestamp)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Content source</p>
                  <p className="mt-1 break-words text-sm text-white">
                    {snapshot?.content_source === "full_content"
                      ? "Full snapshot content"
                      : snapshot?.content_source === "diff.full_text"
                        ? "Full text stored in snapshot diff"
                        : snapshot?.content_source || "Not available"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Snapshot type</p>
                  <p className="mt-1 text-sm text-white">
                    {snapshot?.is_full_snapshot
                      ? "Complete snapshot"
                      : "Not marked as full snapshot"}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4">
                <div className="flex items-center gap-2">
                  <Hash size={15} className="text-indigo-400" />
                  <p className="text-sm font-medium text-white">
                    SHA-256 content hash
                  </p>
                </div>

                {snapshot?.content_hash ? (
                  <>
                    <div className="mt-3 flex flex-col gap-3 rounded-lg bg-slate-950 p-3 sm:flex-row sm:items-center">
                      <p className="min-w-0 flex-1 break-all font-mono text-xs leading-5 text-slate-300">
                        {snapshot.content_hash}
                      </p>
                      <button
                        type="button"
                        onClick={() => void copyHash()}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-white hover:bg-slate-800"
                      >
                        {copied ? (
                          <CheckCircle2 size={14} className="text-emerald-400" />
                        ) : (
                          <Copy size={14} />
                        )}
                        {copied ? "Copied" : "Copy hash"}
                      </button>
                    </div>
                    {copyError && (
                      <p className="mt-2 text-xs text-amber-300">{copyError}</p>
                    )}
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      The hash can help identify the recorded content. It does
                      not establish authorship or prove that the document
                      remained unchanged outside the captured system.
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">
                    No content hash is available.
                  </p>
                )}
              </div>
            </div>
          </details>
        </>
      )}
    </div>
  );
}

function FindingCard({
  finding,
  index,
}: {
  finding: TraceFinding;
  index: number;
}) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">
            Finding {index + 1} · {finding.category.replace(/_/g, " ")}
          </p>
          <h4 className="mt-1 font-semibold text-white">{finding.title}</h4>
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${severityClasses(
            finding.severity
          )}`}
        >
          {finding.severity}
        </span>
      </div>

      <div className="mt-3">
        <p className="text-sm leading-6 text-slate-300">
          {finding.observation}
        </p>
      </div>

      <details className="group mt-3 border-t border-slate-800 pt-3">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-indigo-300">
          <span>Examine finding and supporting evidence</span>
          <ChevronDown
            size={16}
            className="transition group-open:rotate-180"
          />
        </summary>

        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-indigo-400/10 bg-indigo-500/5 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
              TRACE AI interpretation
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {finding.interpretation}
            </p>
          </div>

          {finding.supporting_evidence_ids?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Supporting evidence
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {finding.supporting_evidence_ids.map((id) => (
                  <span
                    key={id}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 font-mono text-xs text-slate-300"
                  >
                    {id}
                  </span>
                ))}
              </div>
            </div>
          )}

          {finding.lecturer_review_question && (
            <div className="rounded-lg border border-amber-400/10 bg-amber-400/5 p-3">
              <p className="text-xs font-semibold text-amber-300">
                Suggested lecturer review
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {finding.lecturer_review_question}
              </p>
            </div>
          )}

          {finding.limitations?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Finding limitations
              </p>
              <ul className="mt-2 space-y-2">
                {finding.limitations.map((limitation, i) => (
                  <li
                    key={`${finding.finding_id}-limitation-${i}`}
                    className="flex gap-2 text-sm leading-5 text-slate-400"
                  >
                    <span className="text-slate-600">•</span>
                    {limitation}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </details>
    </article>
  );
}

function EvidenceEventCard({
  event,
}: {
  event: TraceEvidenceEvent;
}) {
  return (
    <details className="group rounded-xl border border-slate-800 bg-slate-900/50">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-lg bg-slate-800 p-2 text-indigo-300">
            <Activity size={16} />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-xs text-indigo-300">
              {event.evidence_id}
            </p>
            <p className="mt-1 truncate text-sm font-medium capitalize text-white">
              {event.event_type.replace(/_/g, " ")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            {formatDate(event.timestamp)}
          </span>
          <ChevronDown
            size={16}
            className="text-slate-400 transition group-open:rotate-180"
          />
        </div>
      </summary>

      <div className="space-y-3 border-t border-slate-800 p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Words affected</p>
            <p className="mt-1 text-sm font-medium text-white">
              {event.words_affected}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Characters</p>
            <p className="mt-1 text-sm font-medium text-white">
              {event.characters_affected}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sequence</p>
            <p className="mt-1 text-sm font-medium text-white">
              {event.sequence_number ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Source</p>
            <p className="mt-1 break-words text-sm font-medium text-white">
              {event.source || "—"}
            </p>
          </div>
        </div>

        {event.inserted_text_excerpt && (
          <div className="rounded-lg bg-slate-950 p-3">
            <p className="text-xs font-medium text-emerald-300">
              Inserted text
            </p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-400">
              {event.inserted_text_excerpt}
            </p>
          </div>
        )}

        {event.deleted_text_excerpt && (
          <div className="rounded-lg bg-slate-950 p-3">
            <p className="text-xs font-medium text-red-300">
              Deleted text
            </p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-400">
              {event.deleted_text_excerpt}
            </p>
          </div>
        )}
      </div>
    </details>
  );
}

function MachineLearningPanel({
  report,
}: {
  report: TraceAnalysisReport;
}) {
  const ml = report.evidence.machine_learning;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Anomaly review index"
          value={ml.anomaly_score != null ? ml.anomaly_score.toFixed(2) : "—"}
          detail="Heuristic indicator"
          icon={BrainCircuit}
        />
        <StatCard
          label="Model version"
          value={ml.model_version || "—"}
          detail="Analysis model"
          icon={Database}
        />
        <StatCard
          label="Analysis date"
          value={ml.created_at ? formatDate(ml.created_at) : "—"}
          detail="Most recent ML analysis"
          icon={Clock}
        />
      </div>

      {ml.available ? (
        <>
          {ml.analysis_summary && (
            <p className="text-sm leading-6 text-slate-400">
              {ml.analysis_summary}
            </p>
          )}

          {ml.signals && ml.signals.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-white">
                Detected signals
              </h4>
              {ml.signals.map((signal, index) => (
                <div
                  key={`${signal.type}-${index}`}
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium capitalize text-white">
                      {signal.type.replace(/_/g, " ")}
                    </p>
                    <span
                      className={`rounded-full border px-2 py-1 text-xs ${severityClasses(
                        signal.severity
                      )}`}
                    >
                      {signal.severity}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {signal.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {ml.interpretation_warning && (
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
              <div className="flex items-center gap-2 text-amber-300">
                <AlertTriangle size={16} />
                <p className="text-sm font-semibold">Interpretation warning</p>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {ml.interpretation_warning}
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400">
          {ml.message ||
            "Machine-learning results are not available for this submission."}
        </div>
      )}

      <p className="text-xs leading-5 text-slate-500">
        The anomaly review index is not a calibrated probability of AI
        authorship or academic misconduct. It describes patterns that
        require human interpretation.
      </p>
    </div>
  );
}

function InterpretationPanel({
  report,
}: {
  report: TraceAnalysisReport;
}) {
  const evidence = report.evidence;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-400/10 bg-emerald-400/5 p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-emerald-400" />
          <h4 className="text-sm font-semibold text-white">
            Human review remains essential
          </h4>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          TRACE AI separates captured activity from analytical
          interpretations. Findings guide lecturer review; they do not
          automatically determine academic misconduct.
        </p>
      </div>

      <details className="group rounded-xl border border-slate-800 bg-slate-900/50">
        <summary className="flex cursor-pointer list-none items-center justify-between p-4">
          <span className="text-sm font-medium text-white">
            Interpretation rules ({evidence.interpretation_rules.length})
          </span>
          <ChevronDown
            size={16}
            className="text-slate-400 transition group-open:rotate-180"
          />
        </summary>
        <ul className="space-y-3 border-t border-slate-800 p-4">
          {evidence.interpretation_rules.map((rule, index) => (
            <li
              key={`rule-${index}`}
              className="flex gap-2 text-sm leading-6 text-slate-400"
            >
              <CheckCircle2
                size={15}
                className="mt-1 shrink-0 text-emerald-400"
              />
              {rule}
            </li>
          ))}
        </ul>
      </details>

      <details className="group rounded-xl border border-slate-800 bg-slate-900/50">
        <summary className="flex cursor-pointer list-none items-center justify-between p-4">
          <span className="text-sm font-medium text-white">
            Known limitations ({evidence.limitations.length})
          </span>
          <ChevronDown
            size={16}
            className="text-slate-400 transition group-open:rotate-180"
          />
        </summary>
        <ul className="space-y-3 border-t border-slate-800 p-4">
          {evidence.limitations.map((limitation, index) => (
            <li
              key={`limitation-${index}`}
              className="flex gap-2 text-sm leading-6 text-slate-400"
            >
              <AlertCircle
                size={15}
                className="mt-1 shrink-0 text-amber-400"
              />
              {limitation}
            </li>
          ))}
        </ul>
      </details>

      {report.assessment_notice && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
          <p className="text-sm leading-6 text-amber-200">
            {report.assessment_notice}
          </p>
        </div>
      )}
    </div>
  );
}

export default function TraceAIScreen() {
  const { id } = useParams<{ id: string }>();

  const [report, setReport] = useState<TraceAnalysisReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<InvestigationTab>("overview");
  const [showAllEvents, setShowAllEvents] = useState(false);

  const loadReport = useCallback(async (refresh = false) => {
    if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
      setError("Invalid submission ID.");
      setLoading(false);
      return;
    }

    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const result = await Api.traceAnalysis(Number(id));
      setReport(result);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  if (loading) {
    return (
      <div className="flex min-h-[350px] flex-col items-center justify-center gap-3">
        <RefreshCw size={28} className="animate-spin text-indigo-400" />
        <p className="text-sm text-slate-400">
          TRACE AI is retrieving forensic evidence...
        </p>
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="text-red-400" size={22} />
          <h2 className="font-semibold text-white">
            Unable to load TRACE AI investigation
          </h2>
        </div>
        <p className="mt-3 text-sm leading-6 text-slate-400">{error}</p>
        <button
          onClick={() => void loadReport()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  }

  if (!report) return null;

  const summary = report.summary;
  const evidence = report.evidence;
  const ml = evidence.machine_learning;
  const events = evidence.recorded_evidence.events.records;
  const findings = report.findings;
  const finalDocument = evidence.recorded_evidence.final_document;

  const visibleEvents = showAllEvents ? events : events.slice(0, 8);

  return (
    <div className="space-y-5">
      {/* Compact page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2">
            <Sparkles size={17} className="text-indigo-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              DocuSphere Intelligence
            </span>
          </div>
          <h2 className="text-2xl font-semibold text-white">
            TRACE AI Investigation
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Forensic review of the recorded document production history.
          </p>
        </div>

        <button
          onClick={() => void loadReport(true)}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-4 py-2.5 text-sm font-medium text-indigo-300 transition hover:bg-indigo-500/20 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-amber-300">
          Refresh failed. Showing the previously retrieved report. {error}
        </div>
      )}

      {/* Submission identity strip */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Assignment</p>
          <p className="mt-1 truncate text-sm font-semibold text-white">
            {report.submission.assignment.title}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Student: {report.submission.student.username}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <p className="text-xs text-slate-500">Final words</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatNumber(report.submission.final_word_count)}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium uppercase text-emerald-300">
            {report.submission.status.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* Analysis status */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-400/15 bg-indigo-500/5 px-4 py-3">
        <div className="flex items-center gap-3">
          <BrainCircuit size={19} className="text-indigo-300" />
          <div>
            <p className="text-sm font-medium text-white">
              {report.analysis_status === "completed"
                ? "Forensic analysis completed"
                : "Evidence retrieved"}
            </p>
            <p className="text-xs text-slate-400">{summary.message}</p>
          </div>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs ${
            ml.available
              ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
              : "border-amber-400/20 bg-amber-400/10 text-amber-300"
          }`}
        >
          {ml.available ? "ML available" : "ML unavailable"}
        </span>
      </div>

      {/* At-a-glance cards */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Total findings"
          value={summary.finding_count}
          detail="Items requiring review"
          icon={FileSearch}
        />
        <StatCard
          label="High severity"
          value={summary.severity_counts.high}
          detail="Priority review"
          icon={AlertTriangle}
          accent="red"
        />
        <StatCard
          label="Recorded events"
          value={summary.recorded_event_count}
          detail="Captured document activity"
          icon={Activity}
        />
        <StatCard
          label="Snapshots"
          value={summary.snapshot_count}
          detail={`${summary.writing_session_count} writing session(s)`}
          icon={Database}
        />
      </div>

      {/* Investigation tabs */}
      <div className="border-b border-slate-800">
        <div className="-mb-px flex gap-1 overflow-x-auto">
          <TabButton
            active={activeTab === "overview"}
            onClick={() => setActiveTab("overview")}
            icon={Activity}
            label="Overview"
            count={findings.length}
          />
          <TabButton
            active={activeTab === "document"}
            onClick={() => setActiveTab("document")}
            icon={FileText}
            label="Document"
          />
          <TabButton
            active={activeTab === "activity"}
            onClick={() => setActiveTab("activity")}
            icon={Clock}
            label="Activity"
            count={events.length}
          />
          <TabButton
            active={activeTab === "ai"}
            onClick={() => setActiveTab("ai")}
            icon={BrainCircuit}
            label="AI Analysis"
          />
          <TabButton
            active={activeTab === "chat"}
            onClick={() => setActiveTab("chat")}
            icon={MessageSquare}
            label="TRACE AI Chat"
          />
        </div>
      </div>

      {/* OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-5">
          <SectionHeading
            icon={FileSearch}
            title="Forensic findings"
            description="Review the observations generated from recorded document activity."
          />

          {findings.length > 0 ? (
            <div className="space-y-3">
              {findings.map((finding, index) => (
                <FindingCard
                  key={finding.finding_id}
                  finding={finding}
                  index={index}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
              <ShieldCheck
                size={28}
                className="mx-auto text-emerald-400"
              />
              <h4 className="mt-3 font-semibold text-white">
                No findings generated
              </h4>
              <p className="mt-1 text-sm text-slate-400">
                No review findings were generated from the currently
                available evidence.
              </p>
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-center gap-2">
              <Info size={16} className="text-indigo-400" />
              <p className="text-sm font-medium text-white">
                Investigation guidance
              </p>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Findings describe recorded patterns that may warrant further
              examination. A large insertion or unusual activity pattern
              does not independently establish AI authorship or misconduct.
            </p>
          </div>
        </div>
      )}

      {/* DOCUMENT */}
      {activeTab === "document" && (
        <div className="space-y-4">
          <SectionHeading
            icon={FileText}
            title="Document examination"
            description="Review the final recorded document state and its provenance."
          />
          <FinalDocumentEvidenceCard document={finalDocument} />
        </div>
      )}

      {/* ACTIVITY */}
      {activeTab === "activity" && (
        <div className="space-y-4">
          <SectionHeading
            icon={Clock}
            title="Recorded activity"
            description="Inspect individual events captured by the Word add-in and DocuSphere."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div>
              <p className="text-sm font-medium text-white">
                {events.length} returned event records
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Events are returned newest first.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAllEvents((current) => !current)}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              {showAllEvents ? "Show fewer" : `Show all ${events.length}`}
            </button>
          </div>

          {events.length > 0 ? (
            <div className="space-y-2">
              {visibleEvents.map((event) => (
                <EvidenceEventCard
                  key={event.evidence_id}
                  event={event}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 text-sm text-slate-400">
              No recorded events were returned for this submission.
            </div>
          )}

          <p className="text-xs leading-5 text-slate-500">
            Showing {visibleEvents.length} of{" "}
            {evidence.recorded_evidence.events.returned_count} returned
            event records. {evidence.recorded_evidence.events.note}
          </p>
        </div>
      )}

      {/* AI ANALYSIS */}
      {activeTab === "ai" && (
        <div className="space-y-6">
          <div>
            <SectionHeading
              icon={BrainCircuit}
              title="Machine-learning analysis"
              description="Review model signals and their interpretation."
            />
            <MachineLearningPanel report={report} />
          </div>

          <div className="border-t border-slate-800 pt-5">
            <SectionHeading
              icon={Sparkles}
              title="TRACE AI findings"
              description="Detailed observations, interpretations and evidence references."
            />
            {findings.length > 0 ? (
              <div className="space-y-3">
                {findings.map((finding, index) => (
                  <FindingCard
                    key={finding.finding_id}
                    finding={finding}
                    index={index}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                No findings are available.
              </p>
            )}
          </div>

          <div className="border-t border-slate-800 pt-5">
            <SectionHeading
              icon={ShieldCheck}
              title="Interpretation and limitations"
              description="Important safeguards for responsible forensic assessment."
            />
            <InterpretationPanel report={report} />
          </div>
        </div>
      )}

      {/* TRACE AI CONVERSATIONAL ASSISTANT */}
      <div className={activeTab === "chat" ? "block" : "hidden"}>
        <TraceChatPanel submissionId={report.submission.submission_id} />
      </div>

      {/* Report provenance */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4 text-xs text-slate-500">
        <span>
          Report generated: {formatDate(report.system.generated_at)}
        </span>
        <span>DocuSphere Forensics · TRACE AI</span>
      </div>
    </div>
  );
}
