
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Users,
  CheckCircle2,
  Clock3,
  FileText,
} from "lucide-react";

import DashboardLayout from "../components/DashboardLayout";
import { Api, Assignment, Submission } from "../lib/api";

import AssignmentHeader from "./assignment-detail/AssignmentHeader";
import AssignmentStats from "./assignment-detail/AssignmentStats";
import SubmissionFilters from "./assignment-detail/SubmissionFilters";
import SubmissionTable from "./assignment-detail/SubmissionTable";
import SubmissionMobileCards from "./assignment-detail/SubmissionMobileCards";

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
    const submitted = submissions.filter((submission) =>
      ["SUBMITTED", "COMPLETED"].includes(submission.status)
    ).length;

    const inProgress = submissions.filter(
      (submission) => submission.status === "IN_PROGRESS"
    ).length;

    const totalWords = submissions.reduce(
      (sum, submission) =>
        sum + (Number(submission.final_word_count) || 0),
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
    const normalizedSearch = search.trim().toLowerCase();

    return submissions.filter((submission) => {
      const matchesFilter =
        activeFilter === "ALL" ||
        (activeFilter === "SUBMITTED" &&
          ["SUBMITTED", "COMPLETED"].includes(submission.status)) ||
        submission.status === activeFilter;

      const matchesSearch = (submission.student_name || "")
        .toLowerCase()
        .includes(normalizedSearch);

      return matchesFilter && matchesSearch;
    });
  }, [submissions, activeFilter, search]);

  const completionRate = stats.total
    ? Math.round((stats.submitted / stats.total) * 100)
    : 0;

  const handleInspect = (submissionId: number) => {
    navigate(`/submissions/${submissionId}`);
  };

  return (
    <DashboardLayout title={assignment?.title || "Assignment Details"}>
      <div className="mx-auto max-w-7xl space-y-6 pb-10 text-slate-900 dark:text-slate-100">

        {/* Page navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/assignments")}
            className="inline-flex items-center gap-2 rounded-lg py-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft size={16} />
            All assignments
          </button>

          {!loading && !error && (
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          )}
        </div>

        {/* Loading state */}
        {loading && (
          <div className="space-y-5 animate-pulse">
            <div className="h-36 rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900" />

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-24 rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>

            <div className="h-72 rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900" />
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-900/50 dark:bg-rose-950/20">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-rose-100 p-2 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400">
                <AlertCircle size={20} />
              </div>

              <div className="min-w-0">
                <h3 className="font-semibold text-rose-800 dark:text-rose-300">
                  Unable to load assignment
                </h3>
                <p className="mt-1 text-sm text-rose-700/80 dark:text-rose-300/70">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={loadData}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-rose-700"
                >
                  <RefreshCw size={15} />
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Assignment content */}
        {!loading && !error && assignment && (
          <>
            {/* Assignment overview */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
              <AssignmentHeader
                assignment={assignment}
                completionRate={completionRate}
                submitted={stats.submitted}
                total={stats.total}
              />
            </section>

            {/* Statistics */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Submission overview
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {completionRate}% completed
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                <AssignmentStats
                  total={stats.total}
                  submitted={stats.submitted}
                  inProgress={stats.inProgress}
                  totalWords={stats.totalWords}
                />
              </div>
            </section>

            {/* Submissions workspace */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Student submissions
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Search, filter and inspect student work.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {filteredSubmissions.length} displayed
                  </span>
                  <span className="text-slate-400 dark:text-slate-500">
                    of {submissions.length}
                  </span>
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-5">
                <SubmissionFilters
                  search={search}
                  setSearch={setSearch}
                  activeFilter={activeFilter}
                  setActiveFilter={setActiveFilter}
                />

                {filteredSubmissions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center dark:border-slate-700">
                    <div className="mb-3 rounded-xl bg-slate-100 p-3 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <FileText size={22} />
                    </div>

                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      No submissions found
                    </h3>

                    <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                      Try changing your search or selecting a different status filter.
                    </p>

                    {(search || activeFilter !== "ALL") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setActiveFilter("ALL");
                        }}
                        className="mt-4 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <SubmissionTable
                      submissions={filteredSubmissions}
                      onInspect={handleInspect}
                    />

                    <SubmissionMobileCards
                      submissions={filteredSubmissions}
                      onInspect={handleInspect}
                    />
                  </>
                )}
              </div>
            </section>

            {/* Minimal page footer */}
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
              <span>DocuSphere</span>
              <span>Academic workspace</span>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
