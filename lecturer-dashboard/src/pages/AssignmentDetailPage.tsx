
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, AlertCircle, RefreshCw } from "lucide-react";

import DashboardLayout from "../components/DashboardLayout";
import { Api, Assignment, Submission } from "../lib/api";

import AssignmentHeader from "./assignment-detail/AssignmentHeader";
import AssignmentStats from "./assignment-detail/AssignmentStats";
import IntelligenceBanner from "./assignment-detail/IntelligenceBanner";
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
    return submissions.filter((submission) => {
      const matchesFilter =
        activeFilter === "ALL" ||
        (activeFilter === "SUBMITTED" &&
          ["SUBMITTED", "COMPLETED"].includes(submission.status)) ||
        submission.status === activeFilter;

      const matchesSearch = (submission.student_name || "")
        .toLowerCase()
        .includes(search.toLowerCase());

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
      <div className="mx-auto max-w-7xl space-y-8 pb-10">
        {/* Back navigation */}
        <button
          type="button"
          onClick={() => navigate("/assignments")}
          className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to assignments
        </button>

        {/* Loading */}
        {loading && (
          <div className="animate-pulse space-y-5">
            <div className="h-40 rounded-2xl bg-slate-900" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-32 rounded-2xl bg-slate-900"
                />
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

                <p className="mt-1 text-sm text-slate-400">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadData}
              className="mt-5 flex items-center gap-2 rounded-lg bg-rose-500/10 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/20"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {/* Assignment content */}
        {!loading && !error && assignment && (
          <>
            <AssignmentHeader
              assignment={assignment}
              completionRate={completionRate}
              submitted={stats.submitted}
              total={stats.total}
            />

            <AssignmentStats
              total={stats.total}
              submitted={stats.submitted}
              inProgress={stats.inProgress}
              totalWords={stats.totalWords}
            />

            <IntelligenceBanner />

            {/* Submissions */}
            <section className="space-y-5">
              <SubmissionFilters
                search={search}
                setSearch={setSearch}
                activeFilter={activeFilter}
                setActiveFilter={setActiveFilter}
              />

              <SubmissionTable
                submissions={filteredSubmissions}
                onInspect={handleInspect}
              />

              <SubmissionMobileCards
                submissions={filteredSubmissions}
                onInspect={handleInspect}
              />
            </section>

            {/* Footer */}
            <footer className="flex items-center justify-between border-t border-slate-800 pt-5 text-xs text-slate-500">
              <span>DocuSphere Academic Workspace</span>
              <span>{filteredSubmissions.length} displayed</span>
            </footer>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
