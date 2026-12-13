
import { styles } from "../styles/styles";

interface AppHeaderProps {
  authenticated: boolean;
  onLogout: () => void;
  logoutInProgress?: boolean;
}

export default function AppHeader({
  authenticated,
  onLogout,
  logoutInProgress = false,
}: AppHeaderProps) {
  return (
    <div style={styles.header}>
      <div>
        <h1 style={styles.brand}>DocuSphere</h1>

        {authenticated && (
          <p style={styles.headerSubtitle}>
            Student workspace
          </p>
        )}
      </div>

      {authenticated && (
        <button
          type="button"
          style={{
            ...styles.logoutButton,
            opacity: logoutInProgress ? 0.6 : 1,
            cursor: logoutInProgress ? "not-allowed" : "pointer",
          }}
          onClick={onLogout}
          disabled={logoutInProgress}
        >
          <span style={{ marginRight: 5 }}>↪</span>
          {logoutInProgress ? "Logging out..." : "Logout"}
        </button>
      )}
    </div>
  );
}

