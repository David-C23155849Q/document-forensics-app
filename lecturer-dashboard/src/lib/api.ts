
import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";

const defaultApiBaseUrl =
  typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:8000/api/v1`
    : "http://localhost:8000/api/v1";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  }
);

export async function login(username: string, password: string) {
  const { data } = await api.post("/auth/login/", {
    username,
    password,
  });

  if (!data.access) {
    throw new Error("Login failed: access token was not returned.");
  }

  localStorage.setItem("access_token", data.access);

  if (data.refresh) {
    localStorage.setItem("refresh_token", data.refresh);
  }

  if (data.user) {
    localStorage.setItem("user", JSON.stringify(data.user));
  }

  return data.user;
}

export function logout() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");
}

export function currentUser() {
  const raw = localStorage.getItem("user");

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(localStorage.getItem("access_token"));
}

// --------------------------------------------------
// API ERROR HELPER
// --------------------------------------------------

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<any>;
    const data = axiosError.response?.data;

    if (typeof data === "string") return data;
    if (data?.detail) return data.detail;

    if (data && typeof data === "object") {
      return Object.entries(data)
        .map(([key, value]) => {
          const message = Array.isArray(value)
            ? value.join(", ")
            : String(value);

          return `${key}: ${message}`;
        })
        .join(" | ");
    }

    return axiosError.message;
  }

  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export interface Assignment {
  id: number;
  title: string;
  assignment_code: string;
  course: string;
  description: string;
  instructions: string;
  lecturer: number;
  start_time: string;
  deadline: string;
  min_words: number;
  max_words: number;
  total_marks: number;
  allowed_file_type: string;
  status: string;
  created_at: string;
  updated_at: string;
  submission_count: number;
}

export interface AssignmentPayload {
  title: string;
  assignment_code: string;
  course: string;
  description: string;
  instructions: string;
  start_time: string;
  deadline: string;
  min_words: number;
  max_words: number;
  total_marks: number;
  allowed_file_type: string;
  status: string;
}

export interface Submission {
  id: number;
  assignment: number;
  assignment_title: string;
  student: number;
  student_name: string;
  status: string;
  started_at: string | null;
  submitted_at: string | null;
  last_synced_at?: string | null;
  final_word_count: number;
  final_character_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ForensicEventRow {
  id: number;
  client_event_id?: string | null;
  submission?: number;
  session?: number | null;
  event_type: string;
  timestamp: string;
  sequence_number?: number | null;
  document_revision?: number | null;
  source?: string;
  document_position?: number | null;
  paragraph_index?: number | null;
  character_offset?: number | null;
  words_affected: number;
  characters_affected: number;
  inserted_text?: string | null;
  deleted_text?: string | null;
  previous_word_count?: number | null;
  new_word_count?: number | null;
  snapshot_before?: number | null;
  snapshot_after?: number | null;
  detection_method?: string;
  classification_confidence: string;
  metadata?: Record<string, unknown> | null;
  created_at?: string;
}

export interface TimelineSession {
  session_id: number;
  start: string;
  end: string | null;
  active_seconds: number;
  idle_seconds: number;
  events: {
    id: number;
    type: string;
    timestamp: string;
    words_affected: number;
    characters_affected: number;
    confidence: string;
  }[];
}

export interface TimelineDay {
  date: string;
  sessions: TimelineSession[];
}

export interface WordCountPoint {
  timestamp: string;
  word_count: number;
}

export interface AnalyticsResponse {
  word_count_trajectory: WordCountPoint[];
  sessions: {
    session_count: number;
    total_active_seconds: number;
    total_idle_seconds: number;
  };
  events: {
    counts_by_type: Record<string, number>;
    total_events: number;
    max_insertion_words: number;
    longest_inactivity_seconds: number;
  };
}

export interface MLSignal {
  type: string;
  severity: string;
  description: string;
}

export interface MLAnalysis {
  id?: number;
  risk_score?: number;
  risk_level?: string;
  signals: MLSignal[];
  created_at?: string;
}

export interface DocumentState {
  content: string;
  word_count?: number;
  character_count?: number;
  timestamp?: string;
  snapshot_id?: number | null;
  snapshot_sequence?: number | null;
  event_id?: number;
  event_sequence?: number | null;
  event_timestamp?: string;
  matched_snapshot_sequence?: number | null;
  message?: string;
}

export interface ReplayFrame {
  timestamp: string;
  snapshot_id: number | null;
  snapshot_sequence: number | null;
  word_count: number;
  character_count: number;
  content: string;
}

// --------------------------------------------------
// DOCUMENT COMPARISON TYPES
// --------------------------------------------------

export interface DocumentDiffOperation {
  op: "insert" | "delete" | "replace";
  old_words: string[];
  new_words: string[];
  old_start: number;
  new_start: number;
}

export interface DocumentComparisonSummary {
  inserted_words: number;
  deleted_words: number;
  replaced_words: number;
  replacement_operations: number;
  total_change_operations: number;
  before_word_count: number;
  after_word_count: number;
  net_word_change: number;
}

export interface DocumentComparisonEvent {
  id: number;
  event_type?: string;
  timestamp?: string;
  sequence_number?: number | null;
  words_affected?: number;
  characters_affected?: number;
}

export interface DocumentComparison {
  event?: DocumentComparisonEvent;
  before: DocumentState;
  after: DocumentState;
  diff?: DocumentDiffOperation[];
  summary?: DocumentComparisonSummary;
  comparison_available?: boolean;

  // Legacy snapshot comparison fields
  additions?: string;
  deletions?: string;
}


// --------------------------------------------------
// TRACE AI TYPES
// --------------------------------------------------


export interface TraceChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TraceChatRequest {
  question: string;
  history: TraceChatMessage[];
}

export interface TraceChatResponse {
  assistant: string;
  submission_id: number;
  answer: string;
  model: string;
  evidence_version: string | null;
  analysis_notice: string;
}


export interface TraceFinding {
  finding_id: string;
  category: string;
  severity: "high" | "medium" | "low" | "unknown";
  title: string;
  observation: string;
  interpretation: string;
  supporting_evidence_ids: string[];
  limitations: string[];
  lecturer_review_question: string;
}

export interface TraceAnalysisSummary {
  message: string;
  finding_count: number;
  severity_counts: {
    high: number;
    medium: number;
    low: number;
    unknown: number;
  };
  machine_learning_available: boolean;
  recorded_event_count: number;
  writing_session_count: number;
  snapshot_count: number;
}

export interface TraceEvidenceEvent {
  evidence_id: string;
  event_id: number;
  event_type: string;
  timestamp: string;
  sequence_number: number | null;
  document_revision: number | null;
  source: string;
  words_affected: number;
  characters_affected: number;
  previous_word_count: number | null;
  new_word_count: number | null;
  classification_confidence: string;
  detection_method: string;
  session_id: number | null;
  metadata: Record<string, unknown>;
  inserted_text_excerpt: string | null;
  deleted_text_excerpt: string | null;
}

export interface TraceSnapshotMetadata {
  evidence_id: string;
  snapshot_id: number;
  timestamp: string;
  sequence_number: number;
  document_version: number;
  word_count: number;
  character_count: number;
  paragraph_count: number;
  content_changed: boolean;
  is_full_snapshot: boolean;
  content_hash: string;
}

export interface TraceFinalDocumentEvidence {
  available: boolean;
  evidence_id?: string;
  message?: string;

  snapshot?: {
    snapshot_id: number;
    sequence_number: number;
    timestamp: string;
    document_version: number;
    is_full_snapshot: boolean;
    content_source: "full_content" | "diff.full_text";
    content_hash: string;
  };

  document_statistics?: {
    calculated_word_count: number;
    calculated_character_count: number;
    snapshot_word_count: number;
    snapshot_character_count: number;
    submission_word_count: number;
    submission_character_count: number;
    word_count_matches_submission: boolean;
    character_count_matches_submission: boolean;
  };

  document_excerpt?: string;
  excerpt_truncated?: boolean;
  interpretation_note?: string;
}

export interface TraceAnalysisReport {
  system: {
    name: string;
    product: string;
    report_version: string;
    generated_at: string;
  };

  submission: {
    submission_id: number;
    status: string;
    started_at: string | null;
    submitted_at: string | null;
    last_synced_at: string | null;
    final_word_count: number;
    final_character_count: number;
    assignment: {
      id: number;
      title: string;
      code: string;
      course: string;
      total_marks: number;
      minimum_words: number;
      maximum_words: number;
      deadline: string | null;
    };
    student: {
      id: number;
      username: string;
    };
  };

  analysis_status:
    | "completed"
    | "evidence_retrieved_ml_unavailable";

  summary: TraceAnalysisSummary;

  findings: TraceFinding[];

  evidence: {
    system: {
      name: string;
      product: string;
      evidence_version: string;
    };

    submission: TraceAnalysisReport["submission"];

    recorded_evidence: {
      events: {
        records: TraceEvidenceEvent[];
        returned_count: number;
        maximum_records: number;
        note: string;
      };

      writing_sessions: Array<Record<string, unknown>>;

      snapshots: {
        total_snapshots: number;
        latest_snapshot: TraceSnapshotMetadata | null;
        note: string;
      };

      final_document: TraceFinalDocumentEvidence;
    };

    calculated_statistics: Record<string, unknown>;

    machine_learning: {
      available: boolean;
      analysis_id?: number;
      model_version?: string;
      created_at?: string;
      anomaly_score?: number;
      score_type?: string;
      writing_pattern_score?: number;
      insertion_pattern_score?: number;
      editing_pattern_score?: number;
      authorship_consistency_indicator?: number | null;
      analysis_summary?: string;
      signals?: MLSignal[];
      interpretation_warning?: string;
      message?: string;
    };

    interpretation_rules: string[];
    limitations: string[];
  };

  assessment_notice: string;
}


// --------------------------------------------------
// API ENDPOINTS
// --------------------------------------------------

export const Api = {
  // ASSIGNMENTS

  assignments: () =>
    api
      .get<Assignment[] | { results: Assignment[] }>("/assignments/")
      .then((r) => r.data),

  assignment: (id: number) =>
    api.get<Assignment>(`/assignments/${id}/`).then((r) => r.data),

  createAssignment: (payload: AssignmentPayload) =>
    api.post<Assignment>("/assignments/", payload).then((r) => r.data),

  updateAssignment: (
    id: number,
    payload: Partial<AssignmentPayload>
  ) =>
    api
      .patch<Assignment>(`/assignments/${id}/`, payload)
      .then((r) => r.data),

  // SUBMISSIONS

  submissionsForAssignment: (assignmentId: number) =>
    api
      .get<{ results: Submission[] } | Submission[]>(
        `/submissions/?assignment=${assignmentId}`
      )
      .then((r) =>
        Array.isArray(r.data) ? r.data : r.data.results ?? []
      ),

  submission: (id: number) =>
    api.get<Submission>(`/submissions/${id}/`).then((r) => r.data),

  // FORENSIC TIMELINE

  timeline: (submissionId: number) =>
    api
      .get<TimelineDay[]>(`/submissions/${submissionId}/timeline/`)
      .then((r) => r.data),


  

  events: async (
    submissionId: number,
    params?: Record<string, string>
  ): Promise<ForensicEventRow[]> => {
    type EventsResponse = {
      count?: number;
      next: string | null;
      previous: string | null;
      results: ForensicEventRow[];
    } | ForensicEventRow[];

    const allEvents: ForensicEventRow[] = [];
    const visited = new Set<string>();

    let url = `/submissions/${submissionId}/events/`;
    let firstPage = true;

    while (url) {
      if (visited.has(url)) {
        throw new Error("Repeated events pagination URL detected.");
      }

      visited.add(url);

      const response = await api.get<EventsResponse>(url, {
        ...(firstPage ? { params } : {}),
      });

      firstPage = false;

      if (Array.isArray(response.data)) {
        allEvents.push(...response.data);
        break;
      }

      allEvents.push(...(response.data.results ?? []));

      if (!response.data.next) break;

      const next = new URL(response.data.next, API_BASE_URL);

      const base = new URL(API_BASE_URL);
      const apiPrefix = base.pathname.replace(/\/+$/, "") + "/";

      if (
        next.origin !== base.origin ||
        !next.pathname.startsWith(apiPrefix)
      ) {
        throw new Error("Invalid events pagination URL.");
      }

      // Only use the query string. Axios already supplies /api/v1.
      url = `/submissions/${submissionId}/events/${next.search}`;
    }

    return Array.from(
      new Map(allEvents.map((event) => [event.id, event])).values()
    ).sort((a, b) => {
      const timeDifference =
        new Date(a.timestamp).getTime() -
        new Date(b.timestamp).getTime();

      return (
        timeDifference ||
        (a.sequence_number ?? a.id) -
          (b.sequence_number ?? b.id)
      );
    });
  },



  // DOCUMENT RECONSTRUCTION

  documentState: (
    submissionId: number,
    timestamp?: string,
    eventId?: number
  ) =>
    api
      .get<DocumentState>
      (
        `/submissions/${submissionId}/document/state/`,
        {
          params: eventId
            ? { event_id: eventId }
            : timestamp
              ? { timestamp }
              : {},
        }
      )
      .then((r) => r.data),

  // DOCUMENT PLAYBACK

  replay: (submissionId: number, step = 2) =>
    api
      .get<ReplayFrame[]>(
        `/submissions/${submissionId}/replay/`,
        {
          params: { step },
        }
      )
      .then((r) => r.data),
  

  // Existing snapshot-based comparison

  compare: (
    submissionId: number,
    before: number,
    after: number
  ) =>
    api
      .get<DocumentComparison>(
        `/submissions/${submissionId}/compare/`,
        {
          params: { before, after },
        }
      )
      .then((r) => r.data),

  // New event-based comparison

  compareEvent: (
    submissionId: number,
    eventId: number
  ) =>
    api
      .get<DocumentComparison>(
        `/submissions/${submissionId}/compare/`,
        {
          params: { event_id: eventId },
        }
      )
      .then((r) => r.data),

  // ANALYTICS

  analytics: (submissionId: number) =>
    api
      .get<AnalyticsResponse>(
        `/submissions/${submissionId}/analytics/`
      )
      .then((r) => r.data),

  // MACHINE LEARNING ANALYSIS

  mlAnalysis: (submissionId: number) =>
    api
      .get<MLAnalysis | MLAnalysis[] | { results: MLAnalysis[] }>(
        `/submissions/${submissionId}/ml-analysis/`
      )
      .then((r) => r.data),


  
  // TRACE AI INVESTIGATION

  traceAnalysis: (submissionId: number) =>
    api
      .get<TraceAnalysisReport>(
        `/trace-ai/submissions/${submissionId}/analyze/`
      )
      .then((r) => r.data),

  
  traceChat: (
      submissionId: number,
      payload: TraceChatRequest
    ) =>
      api
        .post<TraceChatResponse>(
          `/trace-ai/submissions/${submissionId}/assistant/`,
          payload
        )
        .then((r) => r.data),


      
  // REPORTS

  report: (submissionId: number) =>
    api
      .get(`/submissions/${submissionId}/report/`)
      .then((r) => r.data),

  reportPdf: (submissionId: number) =>
    api
      .get(`/submissions/${submissionId}/report/?format=pdf`, {
        responseType: "blob",
      })
      .then((r) => r.data),
};

// --------------------------------------------------
// OPTIONAL AXIOS RESPONSE ERROR INTERCEPTOR
// --------------------------------------------------

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      console.warn("Authentication token may have expired.");
    }

    return Promise.reject(error);
  }
);
