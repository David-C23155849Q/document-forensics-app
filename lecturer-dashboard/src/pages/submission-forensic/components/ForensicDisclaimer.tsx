
import { ShieldCheck } from "lucide-react";

export default function ForensicDisclaimer() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-indigo-400/15 bg-indigo-500/[0.04] p-4">
      <ShieldCheck
        size={18}
        className="mt-0.5 shrink-0 text-indigo-400"
      />

      <div>
        <p className="text-sm font-medium text-slate-300">
          About DocuSphere forensic analysis
        </p>

        <p className="mt-1 text-xs leading-5 text-slate-500">
          DocuSphere presents recorded document activity, available snapshots and derived metrics to support academic review. Large insertions, unusual editing patterns and inactivity periods are indicators for further examination, not proof of AI-generated content or academic misconduct.
        </p>
      </div>
    </div>
  );
}
