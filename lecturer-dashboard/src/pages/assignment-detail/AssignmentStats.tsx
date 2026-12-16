
import {
  Users,
  CheckCircle2,
  Clock,
  FileText,
} from "lucide-react";

import StatCard from "./StatCard";

interface AssignmentStatsProps {
  total: number;
  submitted: number;
  inProgress: number;
  totalWords: number;
}

export default function AssignmentStats({
  total,
  submitted,
  inProgress,
  totalWords,
}: AssignmentStatsProps) {
  return (
    <section
      aria-label="Submission statistics"
      className="grid grid-cols-2 gap-3 xl:grid-cols-4"
    >
      <StatCard
        title="Total submissions"
        value={total}
        description="Recorded submissions"
        icon={Users}
        accent="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
      />

      <StatCard
        title="Completed"
        value={submitted}
        description="Submitted documents"
        icon={CheckCircle2}
        accent="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
      />

      <StatCard
        title="In progress"
        value={inProgress}
        description="Active student work"
        icon={Clock}
        accent="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
      />

      <StatCard
        title="Total words"
        value={totalWords.toLocaleString()}
        description="Across all submissions"
        icon={FileText}
        accent="bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
      />
    </section>
  );
}
