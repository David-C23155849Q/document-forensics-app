
import type { EventFilter } from "./components/ActivityTimeline";

import type {
  ChartPoint,
  HighlightedText,
} from "./forensicTypes";

import type { useForensicData } from "./hooks/useForensicData";
import type { useDocumentReconstruction } from "./hooks/useDocumentReconstruction";

export type InvestigationData = {
  forensic: ReturnType<typeof useForensicData>;

  reconstruction: ReturnType<typeof useDocumentReconstruction>;

  submissionId: number;

  chartData: ChartPoint[];

  highlightedText: HighlightedText | null;

  statistics: {
    totalEvents: number;
    largeInsertions: number;
    largeDeletions: number;
    longestInactivity: number;
    totalWords: number;
    wordCountLabel: string;
  };

  eventFilter: EventFilter;
  setEventFilter: (filter: EventFilter) => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;
};
