
import {
  ArrowUpRight,
  Eye,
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
      {submissions.map((submission) => (
        <div
          key={submission.id}
          className="rounded-xl border border-slate-800 bg-slate-900 p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 font-semibold text-indigo-300">
                {(submission.student_name || "S")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <p className="text-sm font-medium text-white">
                  {submission.student_name ||
                    `Student #${submission.student}`}
                </p>

                <p className="text-xs text-slate-500">
                  Submission #{submission.id}
                </p>
              </div>
            </div>

            <span
              className={`rounded-full border px-2 py-1 text-[9px] ${
                submissionStyles[submission.status] ||
                submissionStyles.PENDING
              }`}
            >
              {submission.status.replace("_", " ")}
            </span>
          </div>

          <div className="my-4 grid grid-cols-2 gap-3 border-y border-slate-800 py-3">
            <div>
              <p className="text-[10px] text-slate-500">
                Word count
              </p>

              <p className="mt-1 text-sm text-white">
                {(Number(submission.final_word_count) || 0).toLocaleString()}
              </p>
            </div>

            <div>
              <p className="text-[10px] text-slate-500">
                Submitted
              </p>

              <p className="mt-1 text-xs text-white">
                {formatDate(submission.submitted_at)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onInspect(submission.id)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-500/10 py-2.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
          >
            <Eye size={14} />
            Inspect submission
            <ArrowUpRight size={13} />
          </button>
        </div>
      ))}

      {submissions.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center">
          <p className="text-sm text-slate-400">
            No submissions found.
          </p>
        </div>
      )}
    </div>
  );
}
