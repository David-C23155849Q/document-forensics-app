
import {
  Activity,
  Clock3,
  FileText,
  Layers3,
} from "lucide-react";

import StatCard from "./StatCard";

type ForensicStatsProps = {
  totalWords: number;
  wordCountLabel: string;
  totalEvents: number;
  largeInsertions: number;
  longestInactivity: number;
};

export default function ForensicStats({
  totalWords,
  wordCountLabel,
  totalEvents,
  largeInsertions,
  longestInactivity,
}: ForensicStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Final word count"
        value={totalWords.toLocaleString()}
        description={wordCountLabel}
        icon={<FileText size={20} />}
        accent="bg-indigo-500/10 text-indigo-400"
      />

      <StatCard
        label="Recorded events"
        value={totalEvents.toLocaleString()}
        description="Captured document activities"
        icon={<Activity size={20} />}
        accent="bg-sky-500/10 text-sky-400"
      />

      <StatCard
        label="Large insertions"
        value={largeInsertions.toLocaleString()}
        description="Substantial text additions"
        icon={<Layers3 size={20} />}
        accent="bg-amber-500/10 text-amber-400"
      />

      <StatCard
        label="Longest inactivity"
        value={`${longestInactivity} min`}
        description="Longest recorded idle period"
        icon={<Clock3 size={20} />}
        accent="bg-rose-500/10 text-rose-400"
      />
    </div>
  );
}
