
import { useOutletContext } from "react-router-dom";

import DocumentComparison from "../components/DocumentComparison";
import type { InvestigationData } from "../investigationTypes";

export default function DocumentComparisonScreen() {
  const { submissionId, forensic } =
    useOutletContext<InvestigationData>();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Document Comparison
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Compare reconstructed document states to examine how the
          submission changed over time.
        </p>
      </div>

      <DocumentComparison
        submissionId={submissionId}
        event={forensic.selectedEvent}
      />
    </div>
  );
}
