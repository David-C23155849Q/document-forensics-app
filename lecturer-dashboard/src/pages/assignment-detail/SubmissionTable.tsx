
import {
  ArrowUpRight,
  Eye,
} from "lucide-react";

import type { Submission } from "../../lib/api";
import { formatDate, submissionStyles } from "./utils";

interface SubmissionTableProps {
  submissions: Submission[];
  onInspect: (submissionId: number) => void;
}

export default function SubmissionTable({
  submissions,
  onInspect,
}: SubmissionTableProps) {
  return (
    <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block dark:border-slate-800 dark:bg-slate-900/40">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40">
              <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Student
              </th>

              <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Status
              </th>

              <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Word count
              </th>

              <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Submitted
              </th>

              <th className="px-5 py-3 text-right text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Action
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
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
                <tr
                  key={submission.id}
                  className="group transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  {/* Student */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                        {initials || "S"}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                          {studentName}
                        </p>

                        <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                          Submission #{submission.id}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-5 py-3.5">
                    <span
                      className={
                        submissionStyles[submission.status] ||
                        submissionStyles.PENDING
                      }
                    >
                      {submission.status.replace(/_/g, " ")}
                    </span>
                  </td>

                  {/* Word count */}
                  <td className="px-5 py-3.5">
                    <span className="font-medium tabular-nums text-slate-700 dark:text-slate-300">
                      {(
                        Number(submission.final_word_count) || 0
                      ).toLocaleString()}
                    </span>
                    <span className="ml-1 text-[10px] text-slate-400 dark:text-slate-500">
                      words
                    </span>
                  </td>

                  {/* Submitted date */}
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(submission.submitted_at)}
                  </td>

                  {/* Action */}
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onInspect(submission.id)}
                      aria-label={`Inspect ${studentName}'s submission`}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                    >
                      <Eye size={14} />
                      Inspect
                      <ArrowUpRight
                        size={13}
                        className="text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
