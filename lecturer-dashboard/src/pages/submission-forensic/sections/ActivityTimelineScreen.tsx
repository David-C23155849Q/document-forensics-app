
import { useOutletContext } from "react-router-dom";

import ActivityTimeline from "../components/ActivityTimeline";
import EventInspection from "../components/EventInspection";
import type { InvestigationData } from "../investigationTypes";

export default function ActivityTimelineScreen() {
  const {
    forensic,
    eventFilter,
    setEventFilter,
    searchQuery,
    setSearchQuery,
  } = useOutletContext<InvestigationData>();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Activity Timeline
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Explore the recorded document-production events and inspect
          individual activities.
        </p>
      </div>

      <ActivityTimeline
        events={forensic.events}
        selectedEvent={forensic.selectedEvent}
        onSelectEvent={forensic.setSelectedEvent}
        eventFilter={eventFilter}
        onFilterChange={setEventFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <EventInspection event={forensic.selectedEvent} />
    </div>
  );
}
