
import ForensicStats from "../components/ForensicStats";
import ForensicDisclaimer from "../components/ForensicDisclaimer";

type InvestigationOverviewProps = {
  totalWords: number;
  wordCountLabel: string;
  totalEvents: number;
  largeInsertions: number;
  longestInactivity: number;
};

export default function InvestigationOverview({
  totalWords,
  wordCountLabel,
  totalEvents,
  largeInsertions,
  longestInactivity,
}: InvestigationOverviewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Investigation Overview
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          A summary of the submitted document's recorded production activity.
        </p>
      </div>

      <ForensicStats
        totalWords={totalWords}
        wordCountLabel={wordCountLabel}
        totalEvents={totalEvents}
        largeInsertions={largeInsertions}
        longestInactivity={longestInactivity}
      />

      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <h3 className="text-sm font-semibold text-white">
          About this investigation
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          DocuSphere examines recorded document-production activity
          to help lecturers understand how a submission developed.
          Use the investigation tools to inspect recorded events,
          reconstructed document states, comparisons and activity patterns.
        </p>
      </div>

      <ForensicDisclaimer />
    </div>
  );
}
