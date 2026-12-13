
import type {
  AnalyticsResponse,
  ForensicEventRow,
  Submission,
} from "../../lib/api";

export type MLSignal = {
  type: string;
  severity: string;
  description: string;
};

export type EventConfig = {
  color: string;
  bg: string;
  icon: React.ComponentType<{ className?: string }>;
};

export type ForensicData = {
  submission: Submission | null;
  events: ForensicEventRow[];
  analytics: AnalyticsResponse | null;
  mlSignals: MLSignal[];
};

export type ChartPoint = {
  time: string;
  timestamp: number;
  words: number;
};

export type HighlightedText = {
  before: string;
  highlighted: string;
  after: string;
};
