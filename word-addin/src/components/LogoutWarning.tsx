
import type { CSSProperties } from "react";

interface LogoutWarningProps {
  visible: boolean;
  countdown: number;
  onStayLoggedIn: () => void;
  onLogout: () => void;
}

export default function LogoutWarning({
  visible,
  countdown,
  onStayLoggedIn,
  onLogout,
}: LogoutWarningProps) {
  if (!visible) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.warningIcon}>!</div>

        <h2 style={styles.title}>Are you still there?</h2>

        <p style={styles.description}>
          You have been inactive for a while.
          Your WordForensics session will automatically
          end soon.
        </p>

        <div style={styles.countdown}>
          {Math.floor(countdown / 60)}:
          {String(countdown % 60).padStart(2, "0")}
        </div>

        <p style={styles.hint}>
          Time remaining before automatic logout
        </p>

        <button
          type="button"
          style={styles.stayButton}
          onClick={onStayLoggedIn}
        >
          Stay logged in
        </button>

        <button
          type="button"
          style={styles.logoutButton}
          onClick={onLogout}
        >
          Log out now
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.55)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    zIndex: 9999,
  },
  modal: {
    width: "100%",
    maxWidth: 320,
    background: "#fff",
    borderRadius: 10,
    padding: 22,
    textAlign: "center",
    boxShadow: "0 10px 35px rgba(0,0,0,0.2)",
  },
  warningIcon: {
    width: 38,
    height: 38,
    lineHeight: "38px",
    borderRadius: "50%",
    background: "#fef3c7",
    color: "#b45309",
    fontSize: 22,
    fontWeight: 700,
    margin: "0 auto 12px",
  },
  title: {
    fontSize: 17,
    margin: "0 0 8px",
  },
  description: {
    color: "#666",
    fontSize: 12,
    lineHeight: 1.6,
  },
  countdown: {
    fontSize: 34,
    fontWeight: 700,
    color: "#b91c1c",
    marginTop: 15,
    fontVariantNumeric: "tabular-nums",
  },
  hint: {
    fontSize: 10,
    color: "#777",
    marginBottom: 12,
  },
  stayButton: {
    display: "block",
    width: "100%",
    padding: 10,
    background: "#4f46e5",
    color: "#fff",
    border: "none",
    borderRadius: 4,
    marginTop: 8,
    cursor: "pointer",
  },
  logoutButton: {
    background: "none",
    border: "none",
    color: "#b91c1c",
    padding: 10,
    marginTop: 5,
    cursor: "pointer",
    fontSize: 12,
  },
};
