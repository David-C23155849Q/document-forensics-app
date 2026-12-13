
import {
  BookOpen,
  CalendarDays,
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
  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-6 sm:p-8">
      <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
                {assignment.assignment_code || "ASSIGNMENT"}
              </span>

              <span
                className={`rounded-full border px-3 py-1 text-[10px] font-semibold ${
                  statusStyles[assignment.status] || statusStyles.DRAFT
                }`}
              >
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
            {submitted} completed submissions out of {total} recorded
            submissions.
          </p>
        </div>
      </div>
    </section>
  );
}
