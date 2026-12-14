
import { useOutletContext } from "react-router-dom";

import InvestigationOverview from "./InvestigationOverview";
import type { InvestigationData } from "../investigationTypes";

export default function InvestigationOverviewScreen() {
  const { statistics } = useOutletContext<InvestigationData>();

  return (
    <InvestigationOverview
      totalWords={statistics.totalWords}
      wordCountLabel={statistics.wordCountLabel}
      totalEvents={statistics.totalEvents}
      largeInsertions={statistics.largeInsertions}
      longestInactivity={statistics.longestInactivity}
    />
  );
}
