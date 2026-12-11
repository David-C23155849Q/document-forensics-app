
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Plus, Search, RefreshCw, FileText, Clock, CheckCircle2,
  CalendarDays, Pencil, X, AlertCircle, BookOpen, Send, Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import { Api, Assignment, AssignmentPayload } from "../lib/api";

type AssignmentStatus =
  | "ALL" | "ACTIVE" | "SCHEDULED" | "DRAFT" | "CLOSED" | "ARCHIVED";

type AssignmentForm = {
  title: string;
  assignment_code: string;
  course: string;
  description: string;
  instructions: string;
  start_time: string;
  deadline: string;
  total_marks: string;
  min_words: string;
  max_words: string;
  allowed_file_type: string;
  status: string;
};

const emptyForm: AssignmentForm = {
  title: "",
  assignment_code: "",
  course: "",
  description: "",
  instructions: "",
  start_time: "",
  deadline: "",
  total_marks: "100",
  min_words: "0",
  max_words: "0",
  allowed_file_type: "docx",
  status: "DRAFT",
};

const filters: AssignmentStatus[] = [
  "ALL", "ACTIVE", "SCHEDULED", "DRAFT", "CLOSED", "ARCHIVED",
];

// Format an ISO date for datetime-local without changing its displayed local time.
function toLocalInput(value?: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60000);

  return localDate.toISOString().slice(0, 16);
}

function toIso(value: string) {
  return value ? new Date(value).toISOString() : null;
}

function getStatus(status?: string) {
  return (status || "DRAFT").toUpperCase();
}

function formatDate(value?: string | null) {
  if (!value) return "Not set";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusStyle(status: string) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "SCHEDULED":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    case "CLOSED":
      return "bg-orange-500/10 text-orange-400 border-orange-500/20";
    case "ARCHIVED":
      return "bg-gray-500/10 text-gray-400 border-gray-500/20";
    default:
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  }
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none transition focus:border-indigo-500";

const labelClass = "mb-2 block text-sm font-medium text-gray-300";

export default function AssignmentsPage() {
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<AssignmentStatus>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] =
    useState<Assignment | null>(null);

  const [form, setForm] = useState<AssignmentForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadAssignments = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await Api.assignments();
      const data = Array.isArray(response)
        ? response
        : response?.results || [];

      setAssignments(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to load assignments."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    if (!successMessage) return;

    const timeout = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [successMessage]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((assignment) => {
      const status = getStatus(assignment.status);
      const matchesFilter =
        activeFilter === "ALL" || status === activeFilter;

      const query = search.toLowerCase();

      const matchesSearch = [
        assignment.title,
        assignment.course,
        assignment.assignment_code,
      ].some((value) => (value || "").toLowerCase().includes(query));

      return matchesFilter && matchesSearch;
    });
  }, [assignments, activeFilter, search]);

  const statistics = useMemo(() => ({
    total: assignments.length,
    active: assignments.filter(
      (a) => getStatus(a.status) === "ACTIVE"
    ).length,
    scheduled: assignments.filter(
      (a) => getStatus(a.status) === "SCHEDULED"
    ).length,
    submissions: assignments.reduce(
      (total, a) => total + Number(a.submission_count || 0), 0
    ),
  }), [assignments]);

  const openCreateModal = () => {
    setEditingAssignment(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (assignment: Assignment) => {
    setEditingAssignment(assignment);

    setForm({
      title: assignment.title || "",
      assignment_code: assignment.assignment_code || "",
      course: assignment.course || "",
      description: assignment.description || "",
      instructions: assignment.instructions || "",
      start_time: toLocalInput(assignment.start_time),
      deadline: toLocalInput(assignment.deadline),
      total_marks: String(assignment.total_marks ?? 100),
      min_words: String(assignment.min_words ?? 0),
      max_words: String(assignment.max_words ?? 0),
      allowed_file_type: assignment.allowed_file_type || "docx",
      status: getStatus(assignment.status),
    });

    setFormError("");
    setModalOpen(true);
  };

  const updateForm = (field: keyof AssignmentForm, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const validateForm = () => {
    if (!form.title.trim()) return "Assignment title is required.";
    if (!form.assignment_code.trim()) return "Assignment code is required.";
    if (!form.course.trim()) return "Course is required.";
    if (!form.start_time) return "Start date and time are required.";
    if (!form.deadline) return "Deadline is required.";

    const start = new Date(form.start_time).getTime();
    const deadline = new Date(form.deadline).getTime();

    if (Number.isNaN(start) || Number.isNaN(deadline)) {
      return "Please enter valid assignment dates.";
    }

    if (deadline <= start) {
      return "The deadline must be after the start date.";
    }

    if (!form.total_marks || Number(form.total_marks) <= 0) {
      return "Total marks must be greater than zero.";
    }

    const minWords = Number(form.min_words);
    const maxWords = Number(form.max_words);

    if (!Number.isInteger(minWords) || minWords < 0) {
      return "Minimum words must be zero or a positive whole number.";
    }

    if (!Number.isInteger(maxWords) || maxWords < 0) {
      return "Maximum words must be zero or a positive whole number.";
    }

    if (maxWords > 0 && maxWords < minWords) {
      return "Maximum word count cannot be lower than minimum word count.";
    }

    if (!form.allowed_file_type.trim()) {
      return "Allowed file type is required.";
    }

    return "";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError("");

    const payload: AssignmentPayload = {
      title: form.title.trim(),
      assignment_code: form.assignment_code.trim(),
      course: form.course.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
      start_time: toIso(form.start_time)!,
      deadline: toIso(form.deadline)!,
      total_marks: Number(form.total_marks),
      min_words: Number(form.min_words),
      max_words: Number(form.max_words),
      allowed_file_type: form.allowed_file_type,
      status: form.status,
    };

    try {
      if (editingAssignment) {
        await Api.updateAssignment(editingAssignment.id, payload);
        setSuccessMessage("Assignment updated successfully.");
      } else {
        await Api.createAssignment(payload);
        setSuccessMessage("Assignment created successfully.");
      }

      setModalOpen(false);
      setForm(emptyForm);
      setEditingAssignment(null);

      await loadAssignments(true);
    } catch (err: any) {
      const data = err?.response?.data;

      const message =
        data?.detail ||
        (typeof data === "object" && data
          ? Object.entries(data)
              .map(([field, messages]) =>
                `${field}: ${Array.isArray(messages)
                  ? messages.join(", ")
                  : String(messages)}`
              )
              .join(" | ")
          : null) ||
        err?.message ||
        "Unable to save assignment.";

      setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  const stats = [
    {
      label: "Total assignments",
      value: statistics.total,
      icon: FileText,
      color: "text-indigo-400",
      bg: "bg-indigo-500/10",
    },
    {
      label: "Active assignments",
      value: statistics.active,
      icon: CheckCircle2,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Scheduled",
      value: statistics.scheduled,
      icon: CalendarDays,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "Student submissions",
      value: statistics.submissions,
      icon: Send,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[#080b12] px-4 py-6 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-8">

          {/* Header */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <BookOpen size={15} />
                Lecturer workspace
                <span className="text-gray-600">/</span>
                Assignments
              </div>

              <h1 className="mt-3 text-3xl font-bold tracking-tight">
                Assignments
              </h1>

              <p className="mt-2 text-sm text-gray-400">
                Create, manage and monitor student assignments.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => loadAssignments(true)}
                disabled={refreshing}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                onClick={openCreateModal}
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400"
              >
                <Plus size={18} />
                Create assignment
              </button>
            </div>
          </div>

          {/* Success message */}
          {successMessage && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <CheckCircle2 size={18} />
              {successMessage}
              <button
                onClick={() => setSuccessMessage("")}
                className="ml-auto"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/[0.07] bg-[#111722] p-5"
                >
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.bg} ${stat.color}`}>
                    <Icon size={20} />
                  </div>

                  <p className="mt-5 text-3xl font-bold">{stat.value}</p>
                  <p className="mt-1 text-sm text-gray-400">{stat.label}</p>
                </div>
              );
            })}
          </div>

          {/* WordForensics information */}
          <div className="rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-500/10 to-purple-500/5 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                <FileText size={21} />
              </div>
              <div>
                <h3 className="font-semibold">
                  WordForensics assignment monitoring
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-400">
                  Monitor document production evidence, editing activity
                  and forensic analysis when students submit their work.
                </p>
              </div>
            </div>
          </div>

          {/* Assignment list */}
          <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111722]">
            <div className="border-b border-white/[0.07] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Your assignments</h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Manage assignment availability and deadlines.
                  </p>
                </div>

                <div className="relative w-full lg:max-w-sm">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search assignments..."
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
                {filters.map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      activeFilter === filter
                        ? "bg-indigo-500 text-white"
                        : "border border-white/10 bg-white/[0.03] text-gray-400 hover:bg-white/[0.07] hover:text-white"
                    }`}
                  >
                    {filter === "ALL"
                      ? "All assignments"
                      : filter.charAt(0) + filter.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="m-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle size={18} />
                <span>{error}</span>
                <button
                  onClick={() => loadAssignments()}
                  className="ml-auto underline"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="space-y-4 p-5">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-32 animate-pulse rounded-xl bg-white/[0.04]"
                  />
                ))}
              </div>
            ) : filteredAssignments.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.04] text-gray-500">
                  <FileText size={28} />
                </div>

                <h3 className="mt-5 text-lg font-semibold">
                  {search || activeFilter !== "ALL"
                    ? "No matching assignments"
                    : "No assignments yet"}
                </h3>

                <p className="mt-2 max-w-sm text-sm text-gray-400">
                  {search || activeFilter !== "ALL"
                    ? "Try changing your search or selected filter."
                    : "Create your first assignment to start collecting and monitoring student submissions."}
                </p>

                {!search && activeFilter === "ALL" && (
                  <button
                    onClick={openCreateModal}
                    className="mt-6 flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold hover:bg-indigo-400"
                  >
                    <Plus size={17} />
                    Create your first assignment
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {filteredAssignments.map((assignment) => {
                  const status = getStatus(assignment.status);

                  return (
                    <div
                      key={assignment.id}
                      className="group flex flex-col gap-4 p-5 transition hover:bg-white/[0.025] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 gap-4">
                        <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 sm:flex">
                          <FileText size={21} />
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate font-semibold text-white">
                              {assignment.title}
                            </h3>

                            <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide ${getStatusStyle(status)}`}>
                              {status}
                            </span>
                          </div>

                          <p className="mt-1 text-sm text-gray-400">
                            {assignment.course || "No course specified"}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
                            <span className="flex items-center gap-1.5">
                              <Send size={13} />
                              {assignment.submission_count || 0} submissions
                            </span>

                            <span className="flex items-center gap-1.5">
                              <Clock size={13} />
                              Due: {formatDate(assignment.deadline)}
                            </span>

                            <span>
                              {assignment.total_marks ?? 100} marks
                            </span>

                            {assignment.assignment_code && (
                              <span>Code: {assignment.assignment_code}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          onClick={() => navigate(`/assignments/${assignment.id}`)}
                          className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white"
                        >
                          View details
                        </button>

                        <button
                          onClick={() => openEditModal(assignment)}
                          title="Edit assignment"
                          className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:bg-indigo-500/10 hover:text-indigo-300"
                        >
                          <Pencil size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && filteredAssignments.length > 0 && (
              <div className="border-t border-white/[0.07] px-5 py-4 text-xs text-gray-500">
                Showing {filteredAssignments.length} of {assignments.length} assignments
              </div>
            )}
          </section>
        </div>

        {/* Create / Edit modal */}
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !saving) {
                setModalOpen(false);
              }
            }}
          >
            <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#111722] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
                <div>
                  <h2 className="text-xl font-bold">
                    {editingAssignment ? "Edit assignment" : "Create assignment"}
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Configure the assignment details below.
                  </p>
                </div>

                <button
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5">
                  {formError && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                      <AlertCircle size={17} className="mt-0.5 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Assignment title *</label>
                      <input
                        value={form.title}
                        onChange={(e) => updateForm("title", e.target.value)}
                        placeholder="e.g. Database Management Assignment 1"
                        required
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Assignment code *</label>
                      <input
                        value={form.assignment_code}
                        onChange={(e) => updateForm("assignment_code", e.target.value)}
                        placeholder="e.g. CUITM408-A1-2026"
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Course *</label>
                    <input
                      value={form.course}
                      onChange={(e) => updateForm("course", e.target.value)}
                      placeholder="e.g. CUITM 408 - Internet of Things"
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Description</label>
                    <textarea
                      value={form.description}
                      onChange={(e) => updateForm("description", e.target.value)}
                      rows={3}
                      placeholder="Provide a short overview of the assignment..."
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Detailed instructions</label>
                    <textarea
                      value={form.instructions}
                      onChange={(e) => updateForm("instructions", e.target.value)}
                      rows={5}
                      placeholder="Explain the tasks, requirements, submission expectations and any other instructions..."
                      className={`${inputClass} resize-y`}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Start date and time *</label>
                      <input
                        type="datetime-local"
                        value={form.start_time}
                        onChange={(e) => updateForm("start_time", e.target.value)}
                        required
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Submission deadline *</label>
                      <input
                        type="datetime-local"
                        value={form.deadline}
                        onChange={(e) => updateForm("deadline", e.target.value)}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Total marks *</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={form.total_marks}
                        onChange={(e) => updateForm("total_marks", e.target.value)}
                        required
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Allowed file type *</label>
                      <select
                        value={form.allowed_file_type}
                        onChange={(e) => updateForm("allowed_file_type", e.target.value)}
                        className={inputClass}
                      >
                        <option value="docx">Microsoft Word (.docx)</option>
                        <option value="doc">Microsoft Word (.doc)</option>
                        <option value="pdf">PDF (.pdf)</option>
                        <option value="docx,pdf">Word or PDF</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Minimum word count</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.min_words}
                        onChange={(e) => updateForm("min_words", e.target.value)}
                        className={inputClass}
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Use 0 if there is no minimum.
                      </p>
                    </div>

                    <div>
                      <label className={labelClass}>Maximum word count</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.max_words}
                        onChange={(e) => updateForm("max_words", e.target.value)}
                        className={inputClass}
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Use 0 if there is no maximum.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Assignment status *</label>
                    <select
                      value={form.status}
                      onChange={(e) => updateForm("status", e.target.value)}
                      className={inputClass}
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="SCHEDULED">Scheduled</option>
                      <option value="ACTIVE">Active</option>
                      <option value="CLOSED">Closed</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                    <p className="mt-2 text-xs text-gray-500">
                      Draft assignments are hidden from students by your current backend queryset.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] p-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    disabled={saving}
                    className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-gray-300 hover:bg-white/5 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Plus size={17} />
                        {editingAssignment ? "Save changes" : "Create assignment"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
