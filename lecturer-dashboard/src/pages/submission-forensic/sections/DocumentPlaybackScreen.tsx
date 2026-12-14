
import { useOutletContext } from "react-router-dom";

import DocumentPlayback from "../components/DocumentPlayback";
import type { InvestigationData } from "../investigationTypes";

export default function DocumentPlaybackScreen() {
  const { submissionId } =
    useOutletContext<InvestigationData>();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Document Playback
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Explore reconstructed document states in chronological
          order to understand how the submission evolved.
        </p>
      </div>

      <DocumentPlayback submissionId={submissionId} />
    </div>
  );
}
