
import {
  AlertCircle,
  Clock3,
  FileSearch,
} from "lucide-react";

import type { ForensicEventRow } from "../../../lib/api";
import {
  eventLabel,
  formatConfidence,
  formatDate,
} from "../forensicUtils";

import DetailRow from "./DetailRow";

type EventInspectionProps = {
  event: ForensicEventRow | null;
};

export default function EventInspection({
  event,
}: EventInspectionProps) {
  if (!event) {
    return (
      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6">
        <div className="flex items-center gap-2">
          <FileSearch size={18} className="text-indigo-400" />
          <h2 className="font-semibold text-white">
            Event inspection
          </h2>
        </div>

        <p className="mt-6 text-sm text-slate-500">
          Select an activity from the timeline to inspect its recorded details.
        </p>
      </section>
    );
  }

  const eventText =
    event.inserted_text || event.deleted_text || "";

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
          <FileSearch size={19} />
        </div>

        <div>
          <h2 className="font-semibold text-white">
            Event inspection
          </h2>
          <p className="text-xs text-slate-500">
            Recorded event details
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-indigo-400/20 bg-indigo-500/5 p-4">
        <p className="text-sm font-semibold text-indigo-200">
          {eventLabel(event.event_type)}
        </p>

        <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
          <Clock3 size={13} />
          {formatDate(event.timestamp)}
        </div>
      </div>

      <div className="mt-4">
        <DetailRow
          label="Words affected"
          value={event.words_affected}
        />

        <DetailRow
          label="Characters affected"
          value={event.characters_affected}
        />

        <DetailRow
          label="Previous word count"
          value={event.previous_word_count}
        />

        <DetailRow
          label="New word count"
          value={event.new_word_count}
        />

        <DetailRow
          label="Sequence number"
          value={event.sequence_number}
        />

        <DetailRow
          label="Source"
          value={event.source}
        />

        <DetailRow
          label="Detection method"
          value={event.detection_method}
        />

        <DetailRow
          label="Classification confidence"
          value={formatConfidence(event.classification_confidence)}
        />
      </div>

      {eventText && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            {event.inserted_text ? "Inserted text" : "Deleted text"}
          </p>

          <div className="max-h-52 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-slate-950/70 p-4 text-xs leading-6 text-slate-300">
            {eventText}
          </div>
        </div>
      )}

      <div className="mt-5 flex gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3">
        <AlertCircle
          size={17}
          className="mt-0.5 shrink-0 text-amber-400"
        />

        <p className="text-xs leading-5 text-amber-200/80">
          This event describes recorded document activity. Its presence alone does not establish how the text was produced or whether academic misconduct occurred.
        </p>
      </div>
    </section>
  );
}
