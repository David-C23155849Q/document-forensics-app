
import { generateClientId, LocalQueueManager } from "./localQueueManager";
import { syncBatch } from "./api";

export type NetworkStatus =
  | "connected"
  | "synchronizing"
  | "offline"
  | "sync_failed"
  | "sync_complete";

export class SyncService {
  private timer: number | null = null;
  private isFlushing = false;

  private handleOnline = () => {
    void this.flush();
  };

  constructor(
    private submissionId: number,
    private intervalMs: number,
    private onStatusChange: (status: NetworkStatus) => void
  ) {}

  start() {
    if (this.timer !== null) return;

    this.timer = window.setInterval(
      () => void this.flush(),
      this.intervalMs
    );

    window.addEventListener("online", this.handleOnline);

    void this.flush();
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }

    window.removeEventListener("online", this.handleOnline);
  }

  async flush() {
    if (this.isFlushing) return;

    if (!navigator.onLine) {
      this.onStatusChange("offline");
      return;
    }

    this.isFlushing = true;

    try {
      const { events, snapshots } =
        await LocalQueueManager.getUnsynchronized();

      if (events.length === 0 && snapshots.length === 0) {
        this.onStatusChange("connected");
        return;
      }

      this.onStatusChange("synchronizing");

      const result = await syncBatch({
        submission_id: this.submissionId,
        events: events as any[],
        snapshots: snapshots as any[],
        client_timestamp: new Date().toISOString(),
        client_id: generateClientId("client"),
      });

      const syncedEventIds = events
        .map((event: any) => event.client_event_id)
        .filter(
          (id: string) =>
            !result.errors?.some(
              (error: any) => error.event === id
            )
        );

      const syncedSnapshotIds = snapshots
        .map((snapshot: any) => snapshot.client_snapshot_id)
        .filter(
          (id: string) =>
            !result.errors?.some(
              (error: any) => error.snapshot === id
            )
        );

      await LocalQueueManager.markSynchronized(
        syncedEventIds,
        syncedSnapshotIds
      );

      this.onStatusChange(
        result.errors?.length ? "sync_failed" : "sync_complete"
      );
    } catch (error) {
      console.warn(
        "SyncService: flush failed, will retry",
        error
      );

      this.onStatusChange("sync_failed");
    } finally {
      this.isFlushing = false;
    }
  }
}
