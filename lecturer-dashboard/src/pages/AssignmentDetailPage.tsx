
import {
  ArrowLeft,
  ArrowUpRight,
  Search,
  FileText,
  Users,
  Clock3,
  CalendarDays,
  BookOpen,
  Activity,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  ClipboardList,
  Eye,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import DashboardLayout from "../components/DashboardLayout";
import { Api, Assignment, Submission } from "../lib/api";

const statusStyles: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  SCHEDULED: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  CLOSED: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  DRAFT: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  ARCHIVED: "bg-slate-500/10 text-slate-500 border-slate-500/20",
};

const submissionStyles: Record<string, string> = {
  SUBMITTED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  COMPLETED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  IN_PROGRESS: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  PENDING: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  NOT_STARTED: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-400">{title}</span>
        <div className={`rounded-xl p-2.5 ${accent}`}>
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-5 text-3xl font-semibold tracking-tight text-white">
        {value.toLocaleString()}
      </p>

      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default function AssignmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");

  const loadData = useCallback(async () => {
    if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
      setError("Invalid assignment ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [assignmentData, submissionData] = await Promise.all([
        Api.assignment(Number(id)),
        Api.submissionsForAssignment(Number(id)),
      ]);

      setAssignment(assignmentData);
      setSubmissions(submissionData);
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (err.response?.status === 404) {
        setError("This assignment could not be found.");
      } else {
        setError(
          err.response?.data?.detail ||
          "Unable to load assignment information. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const submitted = submissions.filter(
      s => ["SUBMITTED", "COMPLETED"].includes(s.status)
    ).length;

    const inProgress = submissions.filter(
      s => s.status === "IN_PROGRESS"
    ).length;

    const totalWords = submissions.reduce(
      (sum, s) => sum + (Number(s.final_word_count) || 0),
      0
    );

    return {
      total: submissions.length,
      submitted,
      inProgress,
      totalWords,
    };
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter(s => {
      const matchesFilter =
        activeFilter === "ALL" ||
        (activeFilter === "SUBMITTED" &&
          ["SUBMITTED", "COMPLETED"].includes(s.status)) ||
        s.status === activeFilter;

      const matchesSearch =
        (s.student_name || "").toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [submissions, activeFilter, search]);

  const completionRate = stats.total
    ? Math.round((stats.submitted / stats.total) * 100)
    : 0;

  return (
    <DashboardLayout title={assignment?.title || "Assignment Details"}>
      <div className="mx-auto max-w-7xl space-y-8 pb-10">

        {/* Back navigation */}
        <button
          onClick={() => navigate("/assignments")}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
        >
          <ArrowLeft size={16} />
          Back to assignments
        </button>

        {/* Loading */}
        {loading && (
          <div className="animate-pulse space-y-5">
            <div className="h-40 rounded-2xl bg-slate-900" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-32 rounded-2xl bg-slate-900" />
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="text-rose-400" />
              <div>
                <h3 className="font-medium text-rose-300">
                  Unable to load assignment
                </h3>
                <p className="mt-1 text-sm text-slate-400">{error}</p>
              </div>
            </div>

            <button
              onClick={loadData}
              className="mt-5 flex items-center gap-2 rounded-lg bg-rose-500/10 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/20"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {!loading && !error && assignment && (
          <>
            {/* Assignment header */}
            <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-6 sm:p-8">
              <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

              <div className="relative">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="max-w-2xl">
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                        {assignment.assignment_code || "ASSIGNMENT"}
                      </span>

                      <span className={`rounded-full border px-3 py-1 text-[10px] font-semibold ${statusStyles[assignment.status] || statusStyles.DRAFT}`}>
                        {assignment.status}
                      </span>
                    </div>

                    <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      {assignment.title}
                    </h1>

                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-400">
                      <BookOpen size={15} />
                      {assignment.course || "Course not specified"}
                    </p>

                    <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-500">
                      Monitor student participation, review submitted academic
                      documents and inspect document-production evidence.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-3">
                    <CalendarDays size={18} className="text-indigo-400" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">
                        Submission deadline
                      </p>
                      <p className="mt-1 text-sm font-medium text-white">
                        {formatDate(assignment.deadline)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Completion progress */}
                <div className="mt-8 border-t border-slate-800 pt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm text-slate-400">
                      Submission completion
                    </span>
                    <span className="text-sm font-semibold text-white">
                      {completionRate}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                      style={{ width: `${completionRate}%` }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    {stats.submitted} completed submissions out of{" "}
                    {stats.total} recorded submissions.
                  </p>
                </div>
              </div>
            </section>

            {/* Statistics */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total submissions"
                value={stats.total}
                description="Recorded student submissions"
                icon={Users}
                accent="bg-indigo-500/10 text-indigo-400"
              />

              <StatCard
                title="Completed"
                value={stats.submitted}
                description="Submitted documents"
                icon={CheckCircle2}
                accent="bg-emerald-500/10 text-emerald-400"
              />

              <StatCard
                title="In progress"
                value={stats.inProgress}
                description="Active student work"
                icon={Clock}
                accent="bg-amber-500/10 text-amber-400"
              />

              <StatCard
                title="Total words"
                value={stats.totalWords}
                description="Across recorded submissions"
                icon={FileText}
                accent="bg-sky-500/10 text-sky-400"
              />
            </section>

            {/* Intelligence banner */}
            <section className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/60 to-slate-900 p-5 sm:p-6">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />

              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/10 p-3 text-indigo-300">
                    <Sparkles size={23} />
                  </div>

                  <div>
                    <h2 className="font-semibold text-white">
                      Forensic Intelligence
                    </h2>
                    <p className="mt-1 max-w-xl text-sm text-slate-400">
                      Review document-production patterns and investigate
                      individual submissions using WordForensics.
                    </p>
                  </div>
                </div>

                <div className="flex w-fit items-center gap-2 rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-300">
                  <Activity size={14} />
                  Intelligence workspace
                </div>
              </div>
            </section>

            {/* Submissions */}
            <section className="space-y-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Student Submissions
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Select a student to inspect their document history.
                  </p>
                </div>

                <div className="relative w-full lg:max-w-sm">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search students..."
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Submission filters */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {["ALL", "SUBMITTED", "IN_PROGRESS", "PENDING"].map(filter => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`shrink-0 rounded-lg px-4 py-2 text-xs font-medium transition ${
                      activeFilter === filter
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                    }`}
                  >
                    {filter === "ALL"
                      ? "All submissions"
                      : filter.replace("_", " ")}
                  </button>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-800/60 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-4 text-left">Student</th>
                        <th className="px-5 py-4 text-left">Status</th>
                        <th className="px-5 py-4 text-left">Word count</th>
                        <th className="px-5 py-4 text-left">Submitted</th>
                        <th className="px-5 py-4 text-right">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredSubmissions.map(s => (
                        <tr
                          key={s.id}
                          className="border-t border-slate-800 transition hover:bg-slate-800/40"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-xs font-semibold text-indigo-300">
                                {(s.student_name || "S")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <div>
                                <p className="font-medium text-white">
                                  {s.student_name || `Student #${s.student}`}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  Submission #{s.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className={`rounded-full border px-3 py-1 text-[10px] font-medium ${submissionStyles[s.status] || submissionStyles.PENDING}`}>
                              {s.status.replace("_", " ")}
                            </span>
                          </td>

                          <td className="px-5 py-4 font-medium text-slate-300">
                            {(Number(s.final_word_count) || 0).toLocaleString()}
                          </td>

                          <td className="px-5 py-4 text-xs text-slate-400">
                            {formatDate(s.submitted_at)}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => navigate(`/submissions/${s.id}`)}
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:border-indigo-500/40 hover:bg-indigo-500/10"
                            >
                              <Eye size={14} />
                              Inspect
                              <ArrowUpRight size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredSubmissions.length === 0 && (
                  <div className="p-12 text-center">
                    <ClipboardList className="mx-auto text-slate-600" size={30} />
                    <p className="mt-3 text-sm text-slate-400">
                      No submissions found.
                    </p>
                  </div>
                )}
              </div>

              {/* Mobile submission cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredSubmissions.map(s => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 font-semibold text-indigo-300">
                          {(s.student_name || "S").charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="text-sm font-medium text-white">
                            {s.student_name || `Student #${s.student}`}
                          </p>
                          <p className="text-xs text-slate-500">
                            Submission #{s.id}
                          </p>
                        </div>
                      </div>

                      <span className={`rounded-full border px-2 py-1 text-[9px] ${submissionStyles[s.status] || submissionStyles.PENDING}`}>
                        {s.status.replace("_", " ")}
                      </span>
                    </div>

                    <div className="my-4 grid grid-cols-2 gap-3 border-y border-slate-800 py-3">
                      <div>
                        <p className="text-[10px] text-slate-500">Word count</p>
                        <p className="mt-1 text-sm text-white">
                          {(Number(s.final_word_count) || 0).toLocaleString()}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] text-slate-500">Submitted</p>
                        <p className="mt-1 text-xs text-white">
                          {formatDate(s.submitted_at)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => navigate(`/submissions/${s.id}`)}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-500/10 py-2.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
                    >
                      <Eye size={14} />
                      Inspect submission
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                ))}

                {filteredSubmissions.length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center">
                    <p className="text-sm text-slate-400">
                      No submissions found.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <footer className="flex items-center justify-between border-t border-slate-800 pt-5 text-xs text-slate-500">
              <span>WordForensics Academic Workspace</span>
              <span>{filteredSubmissions.length} displayed</span>
            </footer>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
