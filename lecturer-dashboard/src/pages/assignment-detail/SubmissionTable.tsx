
import {
  ArrowUpRight,
  Eye,
  ClipboardList,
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
            {submissions.map((submission) => (
              <tr
                key={submission.id}
                className="border-t border-slate-800 transition hover:bg-slate-800/40"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-xs font-semibold text-indigo-300">
                      {(submission.student_name || "S")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div>
                      <p className="font-medium text-white">
                        {submission.student_name ||
                          `Student #${submission.student}`}
                      </p>

                      <p className="text-[10px] text-slate-500">
                        Submission #{submission.id}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`rounded-full border px-3 py-1 text-[10px] font-medium ${
                      submissionStyles[submission.status] ||
                      submissionStyles.PENDING
                    }`}
                  >
                    {submission.status.replace("_", " ")}
                  </span>
                </td>

                <td className="px-5 py-4 font-medium text-slate-300">
                  {(Number(submission.final_word_count) || 0).toLocaleString()}
                </td>

                <td className="px-5 py-4 text-xs text-slate-400">
                  {formatDate(submission.submitted_at)}
                </td>

                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => onInspect(submission.id)}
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

      {submissions.length === 0 && (
        <div className="p-12 text-center">
          <ClipboardList
            className="mx-auto text-slate-600"
            size={30}
          />

          <p className="mt-3 text-sm text-slate-400">
            No submissions found.
          </p>
        </div>
      )}
    </div>
  );
}
