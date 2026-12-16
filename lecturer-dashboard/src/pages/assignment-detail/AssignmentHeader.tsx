
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
} from "lucide-react";

import type { Assignment } from "../../lib/api";
import { statusStyles, formatDate } from "./utils";

interface AssignmentHeaderProps {
  assignment: Assignment;
  completionRate: number;
  submitted: number;
  total: number;
}

export default function AssignmentHeader({
  assignment,
  completionRate,
  submitted,
  total,
}: AssignmentHeaderProps) {
  const safeCompletionRate = Math.min(
    100,
    Math.max(0, completionRate)
  );

  return (
    <section className="relative overflow-hidden rounded-2xl bg-white p-5 dark:bg-slate-900/60 sm:p-6">
      {/* Subtle accent */}
      <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-indigo-500/5 blur-3xl dark:bg-indigo-500/10" />

      <div className="relative">
        {/* Assignment identification */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            {assignment.assignment_code || "ASSIGNMENT"}
          </span>

          <span
            className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
              statusStyles[assignment.status] || statusStyles.DRAFT
            }`}
          >
            {assignment.status}
          </span>
        </div>

        {/* Title and metadata */}
        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              {assignment.title}
            </h1>

            <div className="mt-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <BookOpen size={15} className="shrink-0 text-indigo-500 dark:text-indigo-400" />
              <span>{assignment.course || "Course not specified"}</span>
            </div>
          </div>

          {/* Deadline */}
          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="rounded-lg bg-white p-2 text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-300">
              <CalendarDays size={17} />
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Submission deadline
              </p>

              <p className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                {formatDate(assignment.deadline)}
              </p>
            </div>
          </div>
        </div>

        {/* Completion progress */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2
                size={16}
                className="text-emerald-600 dark:text-emerald-400"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Submission progress
              </span>
            </div>

            <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
              {safeCompletionRate}%
            </span>
          </div>

          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            role="progressbar"
            aria-label="Submission completion"
            aria-valuenow={safeCompletionRate}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-400"
              style={{ width: `${safeCompletionRate}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {submitted}
            </span>{" "}
            completed out of{" "}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {total}
            </span>{" "}
            recorded submissions
          </p>
        </div>
      </div>
    </section>
  );
}
