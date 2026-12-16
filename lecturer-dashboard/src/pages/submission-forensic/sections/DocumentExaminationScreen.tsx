
import { useOutletContext } from "react-router-dom";

import DocumentViewer from "../components/DocumentViewer";
import type { InvestigationData } from "../investigationTypes";

export default function DocumentExaminationScreen() {
  const {
    reconstruction,
    highlightedText,
    forensic,
  } = useOutletContext<InvestigationData>();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Document Examination
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Examine reconstructed document content and inspect
          recorded insertions and other document activity.
        </p>
      </div>

      <DocumentViewer
        documentText={reconstruction.documentText}
        highlightedText={highlightedText}
        loading={reconstruction.documentLoading}
        error={reconstruction.documentError}
        events={forensic.events}
      />
    </div>
  );
}
