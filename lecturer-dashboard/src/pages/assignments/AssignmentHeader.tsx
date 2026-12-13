
import { BookOpen, Plus, RefreshCw } from "lucide-react";

interface AssignmentHeaderProps {
  refreshing: boolean;
  onRefresh: () => void;
  onCreate: () => void;
}

export default function AssignmentHeader({
  refreshing,
  onRefresh,
  onCreate,
}: AssignmentHeaderProps) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <BookOpen size={15} />
          Lecturer workspace
          <span className="text-gray-600">/</span>
          Assignments
        </div>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
          Assignments
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Create, manage and monitor student assignments.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>

        <button
          type="button"
          onClick={onCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400"
        >
          <Plus size={18} />
          Create assignment
        </button>
      </div>
    </header>
  );
}
