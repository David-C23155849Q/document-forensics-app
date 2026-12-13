
import { useState } from "react";
import { styles } from "../../styles/styles";

interface LoginScreenProps {
  onLogin: (username: string, password: string) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password) return;

    setIsSubmitting(true);

    try {
      await onLogin(username.trim(), password);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={styles.loginPage}>
      
      {/* Brand Icon */}
      <div style={styles.loginBrandIcon}>
        <img
          src="/DocuSphere.png"
          alt="DocuSphere Logo"
          style={styles.loginLogoImage}
        />
      </div>

      <div style={styles.loginIntro}>
        <span style={styles.loginEyebrow}>DocuSphere SYSTEM</span>

        <h2 style={styles.loginTitle}>Welcome back</h2>

        <p style={styles.loginDescription}>
          Sign in to access your assignments and continue your academic work.
        </p>
      </div>

      <div style={styles.loginCard}>
        <div style={styles.loginField}>
          <label style={styles.loginLabel} htmlFor="username">
            Username
          </label>

          <input
            id="username"
            style={styles.input}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Enter your username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            disabled={isSubmitting}
          />
        </div>

        <div style={styles.loginField}>
          <div style={styles.passwordLabelRow}>
            <label style={styles.loginLabel} htmlFor="password">
              Password
            </label>
          </div>

          <div style={styles.passwordInputWrapper}>
            <input
              id="password"
              style={styles.passwordInput}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  void handleLogin();
                }
              }}
              placeholder="Enter your password"
              autoComplete="current-password"
              disabled={isSubmitting}
            />

            <button
              type="button"
              style={styles.passwordToggle}
              onClick={() => setShowPassword((previous) => !previous)}
              disabled={isSubmitting}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <button
          type="button"
          style={{
            ...styles.button,
            ...styles.loginButton,
            opacity: isSubmitting || !username.trim() || !password ? 0.7 : 1,
            cursor:
              isSubmitting || !username.trim() || !password
                ? "not-allowed"
                : "pointer",
          }}
          onClick={() => void handleLogin()}
          disabled={isSubmitting || !username.trim() || !password}
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
          {!isSubmitting && <span style={styles.loginButtonArrow}>→</span>}
        </button>
      </div>

      <div style={styles.loginFooter}>
        <div style={styles.loginSecurity}>
          <span style={styles.securityDot} />
          Secure academic workspace
        </div>

        <p style={styles.loginFooterText}>
          Your document activity is recorded only within the scope of your
          assigned DocuSphere activity.
        </p>
      </div>
    </div>
  );
}
