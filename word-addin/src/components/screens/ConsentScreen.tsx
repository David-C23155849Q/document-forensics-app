
import { styles } from "../../styles/styles";

interface ConsentScreenProps {
  assignmentTitle: string;
  onContinue: () => void;
  onBack: () => void;
}

export default function ConsentScreen({
  assignmentTitle,
  onContinue,
  onBack,
}: ConsentScreenProps) {
  return (
    <div>
      <h2 style={styles.h2}>Document Monitoring Consent</h2>

      <p style={styles.muted}>
        Assignment: {assignmentTitle}
      </p>

      <p style={styles.consentText}>
        The DocuSphere System records document activity associated
        with this assignment, including document changes, timestamps,
        writing sessions, and document snapshots where applicable.
      </p>

      <p style={styles.consentText}>
        It does not monitor unrelated applications or general
        computer activity.
      </p>

      <p style={styles.consentText}>
        By continuing, you acknowledge that document activity will be
        recorded for academic review and forensic analysis.
      </p>

      <button
        type="button"
        style={styles.button}
        onClick={onContinue}
      >
        I Agree - Continue
      </button>

      <button
        type="button"
        style={styles.linkButton}
        onClick={onBack}
      >
        Back
      </button>
    </div>
  );
}
