
import { useEffect, useState } from "react";
import type { NetworkStatus } from "../../services/syncService";
import InfoRow from "../InfoRow";
import { styles } from "../../styles/styles";

interface WritingScreenProps {
  assignment: {
    id: number | string;
    title: string;
  };
  status: NetworkStatus;
  words: number;
  queueSize: number;
  onSubmit: () => void;
}

export default function WritingScreen({
  assignment,
  status,
  words,
  queueSize,
  onSubmit,
}: WritingScreenProps) {
  const [isOnline, setIsOnline] = useState(
    () => navigator.onLine
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const statusLabel: Record<NetworkStatus, string> = {
    connected: "Connected",
    synchronizing: "Synchronizing...",
    offline: "Offline",
    sync_failed: "Sync failed — retrying",
    sync_complete: "Synced",
  };

  return (
    <div>
      <h2 style={styles.h2}>
        {assignment.title}
      </h2>

      <div style={styles.card}>
        <InfoRow
          label="Connection"
          value={isOnline ? "Online" : "Offline"}
        />

        <InfoRow
          label="Synchronization"
          value={statusLabel[status]}
        />

        <InfoRow
          label="Current word count"
          value={String(words)}
        />

        <InfoRow
          label="Pending sync items"
          value={String(queueSize)}
        />

        <InfoRow
          label="Monitoring"
          value="Document activity recording active"
        />
      </div>

      <button
        type="button"
        style={{
          ...styles.button,
          background: "#b91c1c",
        }}
        onClick={onSubmit}
      >
        Submit Assignment
      </button>
    </div>
  );
}
