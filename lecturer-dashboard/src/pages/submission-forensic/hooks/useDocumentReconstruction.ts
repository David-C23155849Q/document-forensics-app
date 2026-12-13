
import { useEffect, useState } from "react";

import {
  Api,
  type Submission,
  type ForensicEventRow,
} from "../../../lib/api";

type UseDocumentReconstructionResult = {
  documentText: string;
  documentLoading: boolean;
  documentError: string;
};

function extractDocumentText(response: unknown): string {
  if (typeof response === "string") {
    return response;
  }

  if (!response || typeof response !== "object") {
    return "";
  }

  const data = response as Record<string, unknown>;

  const content =
    data.content ??
    data.document_text ??
    data.text ??
    data.snapshot;

  return typeof content === "string" ? content : "";
}

export function useDocumentReconstruction(
  submissionId: string | undefined,
  submission: Submission | null,
  selectedEvent: ForensicEventRow | null
): UseDocumentReconstructionResult {
  const [documentText, setDocumentText] = useState("");
  const [documentLoading, setDocumentLoading] = useState(false);
  const [documentError, setDocumentError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDocumentState() {
      const numericSubmissionId = Number(submissionId);

      if (
        !submissionId ||
        !Number.isInteger(numericSubmissionId) ||
        numericSubmissionId <= 0 ||
        !submission
      ) {
        setDocumentText("");
        setDocumentLoading(false);
        setDocumentError("");
        return;
      }

      setDocumentLoading(true);
      setDocumentError("");

      try {
        const response = await Api.documentState(
          numericSubmissionId,
          selectedEvent?.timestamp,
          selectedEvent?.id
        );

        if (!active) return;

        const content = extractDocumentText(response);

        setDocumentText(content);

        if (!content) {
          setDocumentError(
            "No document snapshot was returned for this activity."
          );
        }
      } catch (err) {
        if (!active) return;

        setDocumentText("");

        setDocumentError(
          err instanceof Error
            ? err.message
            : "Could not reconstruct the document state."
        );
      } finally {
        if (active) {
          setDocumentLoading(false);
        }
      }
    }

    void loadDocumentState();

    return () => {
      active = false;
    };
  }, [submissionId, submission, selectedEvent]);

  return {
    documentText,
    documentLoading,
    documentError,
  };
}
