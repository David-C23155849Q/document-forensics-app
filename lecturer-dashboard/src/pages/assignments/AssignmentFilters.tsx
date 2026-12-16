
import { Search } from "lucide-react";
import {
  filters,
  type AssignmentStatus,
  inputClass,
} from "./assignmentUtils";

interface AssignmentFiltersProps {
  search: string;
  setSearch: (value: string) => void;
  activeFilter: AssignmentStatus;
  setActiveFilter: (value: AssignmentStatus) => void;
}

export default function AssignmentFilters({
  search,
  setSearch,
  activeFilter,
  setActiveFilter,
}: AssignmentFiltersProps) {
  return (
    <div className="border-b border-[var(--border-primary)] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Your assignments
          </h2>

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage assignment availability and deadlines.
          </p>
        </div>

        <div className="relative w-full lg:max-w-sm">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search assignments..."
            className={`${inputClass} pl-10`}
          />
        </div>
      </div>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {filters.map((filter) => {
          const active = activeFilter === filter;

          return (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              aria-pressed={active}
              className={`whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                  : "border-[var(--border-secondary)] bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              }`}
            >
              {filter === "ALL"
                ? "All assignments"
                : filter.charAt(0) + filter.slice(1).toLowerCase()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
