
import { styles } from "../styles/styles";

interface InfoRowProps {
  label: string;
  value: string;
}

export default function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div style={styles.row}>
      <span style={styles.muted}>{label}</span>
      <span style={{ textAlign: "right", maxWidth: "65%" }}>
        {value}
      </span>
    </div>
  );
}
