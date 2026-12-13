
import {
  FileText,
  CheckCircle2,
  CalendarDays,
  Send,
} from "lucide-react";

interface AssignmentStatsProps {
  statistics: {
    total: number;
    active: number;
    scheduled: number;
    submissions: number;
  };
}

export default function AssignmentStats({
  statistics,
}: AssignmentStatsProps) {
  const stats = [
    {
      label: "Total assignments",
      value: statistics.total,
      icon: FileText,
      color: "text-indigo-400",
      bg: "bg-indigo-500/10",
    },
    {
      label: "Active assignments",
      value: statistics.active,
      icon: CheckCircle2,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Scheduled",
      value: statistics.scheduled,
      icon: CalendarDays,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "Student submissions",
      value: statistics.submissions,
      icon: Send,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.label}
            className="rounded-2xl border border-white/[0.07] bg-[#111722] p-5"
          >
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.bg} ${stat.color}`}
            >
              <Icon size={20} />
            </div>

            <p className="mt-5 text-3xl font-bold text-white">
              {stat.value.toLocaleString()}
            </p>

            <p className="mt-1 text-sm text-gray-400">
              {stat.label}
            </p>
          </div>
        );
      })}
    </section>
  );
}
