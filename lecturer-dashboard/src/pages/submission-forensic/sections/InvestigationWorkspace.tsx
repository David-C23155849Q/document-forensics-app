
import type { ForensicEventRow } from "../../../lib/api";

import ActivityTimeline, {
  type EventFilter,
} from "../components/ActivityTimeline";

import DocumentViewer from "../components/DocumentViewer";
import DocumentComparison from "../components/DocumentComparison";
import DocumentPlayback from "../components/DocumentPlayback";
import EventInspection from "../components/EventInspection";
import ForensicIndicators from "../components/ForensicIndicators";
import WordCountChart from "../components/WordCountChart";

import type {
  ChartPoint,
  HighlightedText,
} from "../forensicTypes";

type InvestigationWorkspaceProps = {
  submissionId: number;

  events: ForensicEventRow[];
  selectedEvent: ForensicEventRow | null;
  onSelectEvent: (event: ForensicEventRow) => void;

  eventFilter: EventFilter;
  onFilterChange: (filter: EventFilter) => void;

  searchQuery: string;
  onSearchChange: (query: string) => void;

  documentText: string;
  highlightedText: HighlightedText | null;
  documentLoading: boolean;
  documentError: string;

  chartData: ChartPoint[];

  largeInsertions: number;
  largeDeletions: number;
  totalEvents: number;
  longestInactivity: number;
};

export default function InvestigationWorkspace({
  submissionId,
  events,
  selectedEvent,
  onSelectEvent,
  eventFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  documentText,
  highlightedText,
  documentLoading,
  documentError,
  chartData,
  largeInsertions,
  largeDeletions,
  totalEvents,
  longestInactivity,
}: InvestigationWorkspaceProps) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-3">
          <ActivityTimeline
            events={events}
            selectedEvent={selectedEvent}
            onSelectEvent={onSelectEvent}
            eventFilter={eventFilter}
            onFilterChange={onFilterChange}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
          />
        </div>

        <div className="xl:col-span-5">
          <DocumentViewer
            documentText={documentText}
            highlightedText={highlightedText}
            loading={documentLoading}
            error={documentError}
          />
        </div>

        <div className="space-y-5 xl:col-span-4">
          <EventInspection event={selectedEvent} />

          <ForensicIndicators
            largeInsertions={largeInsertions}
            largeDeletions={largeDeletions}
            totalEvents={totalEvents}
            longestInactivity={longestInactivity}
          />
        </div>
      </div>

      {/* BEFORE-AND-AFTER DOCUMENT COMPARISON */}
      <DocumentComparison
        submissionId={submissionId}
        event={selectedEvent}
      />

      {/* DOCUMENT PLAYBACK */}
      <DocumentPlayback
        submissionId={submissionId}
      />

      {/* WORD COUNT PROGRESSION */}
      <WordCountChart data={chartData} />
    </div>
  );
}
