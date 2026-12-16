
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
        <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
          <BookOpen size={15} />
          Lecturer workspace
          <span className="text-[var(--text-muted)]">/</span>
          Assignments
        </div>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Assignments
        </h1>

        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Create, manage and monitor student assignments.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-secondary)] px-4 py-3 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>

        <button
          type="button"
          onClick={onCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-90"
        >
          <Plus size={18} />
          Create assignment
        </button>
      </div>
    </header>
  );
}
