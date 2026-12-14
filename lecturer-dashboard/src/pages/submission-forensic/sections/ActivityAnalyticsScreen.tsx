
import { useOutletContext } from "react-router-dom";

import WordCountChart from "../components/WordCountChart";
import ForensicIndicators from "../components/ForensicIndicators";

import type { InvestigationData } from "../investigationTypes";

export default function ActivityAnalyticsScreen() {
  const { chartData, statistics } =
    useOutletContext<InvestigationData>();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Activity Analytics
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Review document word-count progression and indicators
          derived from recorded document activity.
        </p>
      </div>

      <WordCountChart data={chartData} />

      <ForensicIndicators
        largeInsertions={statistics.largeInsertions}
        largeDeletions={statistics.largeDeletions}
        totalEvents={statistics.totalEvents}
        longestInactivity={statistics.longestInactivity}
      />

      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <h3 className="text-sm font-semibold text-white">
          Understanding these analytics
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          These metrics summarise activity captured through the
          DocuSphere Word add-in. They help lecturers identify
          patterns that may warrant closer examination.
          Large insertions, deletions and inactivity periods
          are indicators for review, not proof of AI-generated
          content or academic misconduct.
        </p>
      </div>
    </div>
  );
}
