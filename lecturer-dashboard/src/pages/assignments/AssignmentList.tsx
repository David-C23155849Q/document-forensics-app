
import {
  AlertCircle,
  FileText,
  Plus,
} from "lucide-react";

import type { Assignment } from "../../lib/api";
import type { AssignmentStatus } from "./assignmentUtils";

import AssignmentCard from "./AssignmentCard";

interface AssignmentListProps {
  assignments: Assignment[];
  loading: boolean;
  error: string;
  search: string;
  activeFilter: AssignmentStatus;
  onRetry: () => void;
  onCreate: () => void;
  onView: (id: Assignment["id"]) => void;
  onEdit: (assignment: Assignment) => void;
}

export default function AssignmentList({
  assignments,
  loading,
  error,
  search,
  activeFilter,
  onRetry,
  onCreate,
  onView,
  onEdit,
}: AssignmentListProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111722]">
      {error && (
        <div className="m-5 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            onClick={onRetry}
            className="ml-auto underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4 p-5">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl bg-white/[0.04]"
            />
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.04] text-gray-500">
            <FileText size={28} />
          </div>

          <h3 className="mt-5 text-lg font-semibold text-white">
            {search || activeFilter !== "ALL"
              ? "No matching assignments"
              : "No assignments yet"}
          </h3>

          <p className="mt-2 max-w-sm text-sm text-gray-400">
            {search || activeFilter !== "ALL"
              ? "Try changing your search or selected filter."
              : "Create your first assignment to start collecting and monitoring student submissions."}
          </p>

          {!search && activeFilter === "ALL" && (
            <button
              type="button"
              onClick={onCreate}
              className="mt-6 flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-400"
            >
              <Plus size={17} />
              Create your first assignment
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06]">
          {assignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              onView={onView}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}

      {!loading && assignments.length > 0 && (
        <div className="border-t border-white/[0.07] px-5 py-4 text-xs text-gray-500">
          Showing {assignments.length} matching assignments
        </div>
      )}
    </section>
  );
}
