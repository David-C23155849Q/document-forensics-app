
import {
  FileText,
  Send,
  Clock,
  Pencil,
} from "lucide-react";

import type { Assignment } from "../../lib/api";
import {
  formatDate,
  getStatus,
  getStatusStyle,
} from "./assignmentUtils";

interface AssignmentCardProps {
  assignment: Assignment;
  onView: (id: Assignment["id"]) => void;
  onEdit: (assignment: Assignment) => void;
}

export default function AssignmentCard({
  assignment,
  onView,
  onEdit,
}: AssignmentCardProps) {
  const status = getStatus(assignment.status);

  return (
    <article className="group flex flex-col gap-4 p-5 transition hover:bg-white/[0.025] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-4">
        <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 sm:flex">
          <FileText size={21} />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-semibold text-white">
              {assignment.title}
            </h3>

            <span
              className={`rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide ${getStatusStyle(status)}`}
            >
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
              <span>
                Code: {assignment.assignment_code}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => onView(assignment.id)}
          className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
          View details
        </button>

        <button
          type="button"
          onClick={() => onEdit(assignment)}
          title="Edit assignment"
          aria-label="Edit assignment"
          className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:bg-indigo-500/10 hover:text-indigo-300"
        >
          <Pencil size={15} />
        </button>
      </div>
    </article>
  );
}
