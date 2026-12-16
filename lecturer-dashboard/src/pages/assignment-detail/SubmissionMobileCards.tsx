
import {
  ArrowUpRight,
  Eye,
  CalendarDays,
  FileText,
} from "lucide-react";

import type { Submission } from "../../lib/api";
import { formatDate, submissionStyles } from "./utils";

interface SubmissionMobileCardsProps {
  submissions: Submission[];
  onInspect: (submissionId: number) => void;
}

export default function SubmissionMobileCards({
  submissions,
  onInspect,
}: SubmissionMobileCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:hidden">
      {submissions.map((submission) => {
        const studentName =
          submission.student_name ||
          `Student #${submission.student}`;

        const initials = studentName
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part.charAt(0).toUpperCase())
          .join("");

        return (
          <article
            key={submission.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900/60"
          >
            {/* Student details */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                  {initials || "S"}
                </div>

                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {studentName}
                  </h3>

                  <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                    Submission #{submission.id}
                  </p>
                </div>
              </div>

              <span
                className={
                  submissionStyles[submission.status] ||
                  submissionStyles.PENDING
                }
              >
                {submission.status.replace(/_/g, " ")}
              </span>
            </div>

            {/* Submission metadata */}
            <div className="my-4 grid grid-cols-2 gap-3 border-y border-slate-100 py-3 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500">
                  <FileText size={13} />
                  <span className="text-[10px] font-medium">
                    Word count
                  </span>
                </div>

                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                  {(
                    Number(submission.final_word_count) || 0
                  ).toLocaleString()}
                  <span className="ml-1 text-[10px] font-normal text-slate-400">
                    words
                  </span>
                </p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500">
                  <CalendarDays size={13} />
                  <span className="text-[10px] font-medium">
                    Submitted
                  </span>
                </div>

                <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {formatDate(submission.submitted_at)}
                </p>
              </div>
            </div>

            {/* Inspect action */}
            <button
              type="button"
              onClick={() => onInspect(submission.id)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
            >
              <Eye size={14} />
              Inspect submission
              <ArrowUpRight size={13} />
            </button>
          </article>
        );
      })}
    </div>
  );
}
