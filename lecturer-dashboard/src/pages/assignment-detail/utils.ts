
export const statusStyles: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  SCHEDULED: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  CLOSED: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  DRAFT: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  ARCHIVED: "bg-slate-500/10 text-slate-500 border-slate-500/20",
};

export const submissionStyles: Record<string, string> = {
  SUBMITTED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  COMPLETED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  IN_PROGRESS: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  PENDING: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  NOT_STARTED: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

export function formatDate(value: string | null | undefined) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
