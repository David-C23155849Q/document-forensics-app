
import {
  Activity,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

type ForensicHeaderProps = {
  studentName: string;
  assignmentTitle: string;
  status?: string;
};

export default function ForensicHeader({
  studentName,
  assignmentTitle,
  status,
}: ForensicHeaderProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back to submissions
      </button>

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck
              size={15}
              className="text-indigo-400"
            />

            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
              DocuSphere / Forensic Investigation
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {studentName || "Unknown Student"}
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            {assignmentTitle || "Untitled assignment"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {status && (
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
              {status.replace(/_/g, " ")}
            </span>
          )}

          <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5">
            <Activity
              size={14}
              className="text-emerald-400"
            />

            <span className="text-xs font-medium text-emerald-300">
              Investigation loaded
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
