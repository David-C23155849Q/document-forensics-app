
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
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Total submissions"
        value={total}
        description="Recorded student submissions"
        icon={Users}
        accent="bg-indigo-500/10 text-indigo-400"
      />

      <StatCard
        title="Completed"
        value={submitted}
        description="Submitted documents"
        icon={CheckCircle2}
        accent="bg-emerald-500/10 text-emerald-400"
      />

      <StatCard
        title="In progress"
        value={inProgress}
        description="Active student work"
        icon={Clock}
        accent="bg-amber-500/10 text-amber-400"
      />

      <StatCard
        title="Total words"
        value={totalWords}
        description="Across recorded submissions"
        icon={FileText}
        accent="bg-sky-500/10 text-sky-400"
      />
    </section>
  );
}
