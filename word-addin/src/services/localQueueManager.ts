
import { DBSchema, IDBPDatabase, openDB } from "idb";

interface QueueDB extends DBSchema {
  events: {
    key: string;
    value: Record<string, unknown>;
  };
  snapshots: {
    key: string;
    value: Record<string, unknown>;
  };
}

const DB_NAME = "word-forensics-queue";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<QueueDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<QueueDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("events")) {
          db.createObjectStore("events");
        }

        if (!db.objectStoreNames.contains("snapshots")) {
          db.createObjectStore("snapshots");
        }
      },
    });
  }

  return dbPromise;
}

export const LocalQueueManager = {
  async addEvent(
    event: Record<string, unknown> & {
      client_event_id: string;
    }
  ) {
    const db = await getDb();

    await db.put("events", event, event.client_event_id);
  },

  async addSnapshot(
    snapshot: Record<string, unknown> & {
      client_snapshot_id: string;
    }
  ) {
    const db = await getDb();

    await db.put(
      "snapshots",
      snapshot,
      snapshot.client_snapshot_id
    );
  },

  async getUnsynchronized() {
    const db = await getDb();

    const [events, snapshots] = await Promise.all([
      db.getAll("events"),
      db.getAll("snapshots"),
    ]);

    return { events, snapshots };
  },

  async markSynchronized(
    eventIds: string[],
    snapshotIds: string[]
  ) {
    const db = await getDb();

    const tx = db.transaction(
      ["events", "snapshots"],
      "readwrite"
    );

    await Promise.all([
      ...eventIds.map((id) => tx.objectStore("events").delete(id)),
      ...snapshotIds.map((id) =>
        tx.objectStore("snapshots").delete(id)
      ),
    ]);

    await tx.done;
  },

  async queueSize() {
    const db = await getDb();

    const [events, snapshots] = await Promise.all([
      db.count("events"),
      db.count("snapshots"),
    ]);

    return events + snapshots;
  },

  async clearQueue() {
    const db = await getDb();

    const tx = db.transaction(
      ["events", "snapshots"],
      "readwrite"
    );

    await Promise.all([
      tx.objectStore("events").clear(),
      tx.objectStore("snapshots").clear(),
    ]);

    await tx.done;
  },
};

export function generateClientId(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}
