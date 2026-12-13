
import { Search } from "lucide-react";

interface SubmissionFiltersProps {
  search: string;
  setSearch: (value: string) => void;
  activeFilter: string;
  setActiveFilter: (value: string) => void;
}

const filters = [
  "ALL",
  "SUBMITTED",
  "IN_PROGRESS",
  "PENDING",
];

export default function SubmissionFilters({
  search,
  setSearch,
  activeFilter,
  setActiveFilter,
}: SubmissionFiltersProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Student Submissions
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Select a student to inspect their document history.
          </p>
        </div>

        <div className="relative w-full lg:max-w-sm">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search students..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            className={`shrink-0 rounded-lg px-4 py-2 text-xs font-medium transition ${
              activeFilter === filter
                ? "bg-indigo-600 text-white"
                : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
            }`}
          >
            {filter === "ALL"
              ? "All submissions"
              : filter.replace("_", " ")}
          </button>
        ))}
      </div>
    </div>
  );
}
