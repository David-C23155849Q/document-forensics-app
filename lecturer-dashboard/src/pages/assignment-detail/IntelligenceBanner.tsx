
import { Activity, Sparkles } from "lucide-react";

export default function IntelligenceBanner() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/60 to-slate-900 p-5 sm:p-6">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/10 p-3 text-indigo-300">
            <Sparkles size={23} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-white">
                TRACE AI Intelligence
              </h2>

              <span className="rounded-full border border-indigo-400/20 bg-indigo-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-indigo-300">
                Powered by DocuSphere
              </span>
            </div>

            <p className="mt-1 max-w-xl text-sm text-slate-400">
              Explore document-production patterns and review student
              submissions with intelligent forensic insights.
            </p>
          </div>
        </div>

        <div className="flex w-fit items-center gap-2 rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-300">
          <Activity size={14} />
          Intelligence workspace
        </div>
      </div>
    </section>
  );
}
