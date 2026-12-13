
import {
  generateClientId,
  LocalQueueManager,
} from "./localQueueManager";

import { syncBatch } from "./api";

export type NetworkStatus =
  | "connected"
  | "synchronizing"
  | "offline"
  | "sync_failed"
  | "sync_complete";

type QueuedRecord = Record<string, unknown> & {
  submission_id?: number | string;
};

interface SyncError {
  event?: string;
  snapshot?: string;
}

export class SyncService {
  private timer: number | null = null;
  private isFlushing = false;

  private isStopped = true;
  private generation = 0;

  private handleOnline = () => {
    void this.flush();
  };

  constructor(
    private submissionId: number,
    private intervalMs: number,
    private onStatusChange: (status: NetworkStatus) => void
  ) {}

  start() {
    if (!this.isStopped) return;

    this.isStopped = false;
    this.generation++;

    this.timer = window.setInterval(
      () => void this.flush(),
      this.intervalMs
    );

    window.addEventListener("online", this.handleOnline);

    void this.flush();
  }

  stop() {
    if (this.isStopped) return;

    this.isStopped = true;
    this.generation++;

    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }

    window.removeEventListener("online", this.handleOnline);
  }

  private isCurrent(generation: number): boolean {
    return (
      !this.isStopped &&
      generation === this.generation
    );
  }

  async flush() {
    if (this.isStopped || this.isFlushing) return;

    const generation = this.generation;

    if (!navigator.onLine) {
      if (this.isCurrent(generation)) {
        this.onStatusChange("offline");
      }
      return;
    }

    this.isFlushing = true;

    try {
      const {
        events: allEvents,
        snapshots: allSnapshots,
      } = await LocalQueueManager.getUnsynchronized();

      if (!this.isCurrent(generation)) return;

      // Only synchronize records belonging to this submission.
      const events = (allEvents as QueuedRecord[]).filter(
        (event) =>
          Number(event.submission_id) === this.submissionId
      );

      const snapshots = (
        allSnapshots as QueuedRecord[]
      ).filter(
        (snapshot) =>
          Number(snapshot.submission_id) === this.submissionId
      );

      if (events.length === 0 && snapshots.length === 0) {
        this.onStatusChange("connected");
        return;
      }

      this.onStatusChange("synchronizing");

      const result = await syncBatch({
        submission_id: this.submissionId,
        events,
        snapshots,
        client_timestamp: new Date().toISOString(),
        client_id: generateClientId("client"),
      });

      // Do not modify the local queue after this service
      // has been stopped or its lifecycle invalidated.
      if (!this.isCurrent(generation)) return;

      const errors: SyncError[] = Array.isArray(result.errors)
        ? result.errors
        : [];

      const failedEventIds = new Set(
        errors
          .map((error: SyncError) => error.event)
          .filter((id): id is string => Boolean(id))
      );

      const failedSnapshotIds = new Set(
        errors
          .map((error: SyncError) => error.snapshot)
          .filter((id): id is string => Boolean(id))
      );

      // Keep records with missing IDs in the queue.
      // They cannot safely be acknowledged or deleted.
      const syncedEventIds = events
        .map((event) => event.client_event_id)
        .filter(
          (id): id is string =>
            typeof id === "string" &&
            id.length > 0 &&
            !failedEventIds.has(id)
        );

      const syncedSnapshotIds = snapshots
        .map((snapshot) => snapshot.client_snapshot_id)
        .filter(
          (id): id is string =>
            typeof id === "string" &&
            id.length > 0 &&
            !failedSnapshotIds.has(id)
        );

      if (!this.isCurrent(generation)) return;

      await LocalQueueManager.markSynchronized(
        syncedEventIds,
        syncedSnapshotIds
      );

      if (!this.isCurrent(generation)) return;

      this.onStatusChange(
        errors.length > 0
          ? "sync_failed"
          : "sync_complete"
      );
    } catch (error) {
      if (this.isCurrent(generation)) {
        console.warn(
          "SyncService: flush failed, records will be retried",
          error
        );

        this.onStatusChange("sync_failed");
      }
    } finally {
      this.isFlushing = false;
    }
  }
}
