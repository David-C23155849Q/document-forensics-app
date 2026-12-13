
import { useCallback, useEffect, useRef, useState } from "react";

import {
  currentUser,
  endSession,
  fetchMyAssignments,
  isAuthenticated,
  login,
  logout,
  startSession,
  startSubmission,
  submitAssignment,
} from "./services/api";

import {
  DEFAULT_CONFIG,
  DocumentMonitor,
} from "./services/documentMonitor";

import {
  SyncService,
} from "./services/syncService";

import type {
  NetworkStatus,
} from "./services/syncService";

import AppHeader from "./components/AppHeader";
import LogoutWarning from "./components/LogoutWarning";

import LoginScreen from "./components/screens/LoginScreen";
import AssignmentListScreen from "./components/screens/AssignmentListScreen";
import ConsentScreen from "./components/screens/ConsentScreen";
import WritingScreen from "./components/screens/WritingScreen";

import { useInactivityLogout } from "./hooks/useInactivityLogout";
import { styles } from "./styles/styles";

import type { Assignment } from "./types";

type Screen = "login" | "assignments" | "consent" | "writing";

export default function App() {
  const [screen, setScreen] = useState<Screen>(
    isAuthenticated() ? "assignments" : "login"
  );

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);

  const [submission, setSubmission] = useState<any | null>(null);
  const [session, setSession] = useState<any | null>(null);

  const [status, setStatus] = useState<NetworkStatus>("connected");
  const [words, setWords] = useState(0);
  const [queueSize, setQueueSize] = useState(0);

  const [error, setError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const syncRef = useRef<SyncService | null>(null);
  const logoutInProgressRef = useRef(false);

  const authenticated = isAuthenticated();

  // Load assignments when the student opens the assignment screen.
  useEffect(() => {
    if (screen !== "assignments") return;

    let cancelled = false;

    async function loadAssignments() {
      try {
        setError(null);

        const result = await fetchMyAssignments();

        if (!cancelled) {
          setAssignments(result);
        }
      } catch (err) {
        console.error("Assignment loading failed:", err);

        if (!cancelled) {
          setError("Could not load assignments.");
        }
      }
    }

    void loadAssignments();

    return () => {
      cancelled = true;
    };
  }, [screen]);

  // Start document monitoring and synchronization.
  useEffect(() => {
    if (
      screen !== "writing" ||
      !submission ||
      !session
    ) {
      return;
    }

    const monitor = new DocumentMonitor(
      submission.id,
      session.id,
      DEFAULT_CONFIG,
      (state) => {
        setWords(state.wordCount);
        setQueueSize(state.queueSize);
      }
    );

    const sync = new SyncService(
      submission.id,
      DEFAULT_CONFIG.snapshotIntervalMs * 10,
      setStatus
    );

    syncRef.current = sync;

    monitor.start();
    sync.start();

    return () => {
      monitor.stop();
      sync.stop();

      if (syncRef.current === sync) {
        syncRef.current = null;
      }
    };
  }, [screen, submission, session]);

  // Logout without submitting or finalizing the assignment.
  const handleLogout = useCallback(async () => {
    if (logoutInProgressRef.current) return;

    logoutInProgressRef.current = true;
    setIsLoggingOut(true);
    setError(null);

    try {
      // Try to synchronize pending forensic records.
      if (syncRef.current) {
        await syncRef.current.flush();
      }

      // Close the current tracking session.
      // This does NOT submit the assignment.
      if (session) {
        await endSession(session.id, 0, 0);
      }
    } catch (err) {
      console.error(
        "Synchronization or session closing failed during logout:",
        err
      );
    } finally {
      // Remove authentication credentials.
      logout();

      // Reset application state.
      setAssignments([]);
      setSelectedAssignment(null);
      setSubmission(null);
      setSession(null);

      setWords(0);
      setQueueSize(0);
      setStatus("connected");

      setScreen("login");

      setIsLoggingOut(false);
      logoutInProgressRef.current = false;
    }
  }, [session]);

  // Automatic inactivity logout.
  const {
    showWarning,
    countdown,
    stayLoggedIn,
  } = useInactivityLogout({
    enabled: authenticated,
    onLogout: handleLogout,
    timeout: 15 * 60 * 1000,
    warningDuration: 60,
  });

  // Word count changes indicate activity in the monitored document.
  useEffect(() => {
    if (screen === "writing" && words >= 0) {
      stayLoggedIn();
    }
  }, [words, screen, stayLoggedIn]);

  // Student login.
  async function handleLogin(
    username: string,
    password: string
  ) {
    try {
      setError(null);

      await login(username, password);

      logoutInProgressRef.current = false;
      setScreen("assignments");
    } catch (err) {
      console.error("Login failed:", err);

      setError(
        "Login failed. Check your credentials or backend connection."
      );
    }
  }

  // Open an assignment and display the consent screen.
  function handleOpenAssignment(assignment: Assignment) {
    setError(null);
    setSelectedAssignment(assignment);
    setScreen("consent");
  }

  // Start the assignment writing session.
  async function handleStartWriting() {
    if (!selectedAssignment) return;

    try {
      setError(null);

      const newSubmission = await startSubmission(
        selectedAssignment.id
      );

      const newSession = await startSession(
        newSubmission.id
      );

      setSubmission(newSubmission);
      setSession(newSession);

      setWords(0);
      setQueueSize(0);
      setStatus("connected");

      setScreen("writing");
    } catch (err: any) {
      console.error("Could not start writing:", err);
      console.error("Backend response:", err?.response?.data);

      const backendError = err?.response?.data;

      setError(
        backendError
          ? `Could not start assignment: ${JSON.stringify(backendError)}`
          : "Could not start assignment. Please check your connection and try again."
      );
    }
  }

  // Submit the assignment.
  async function handleSubmit() {
    if (!submission || !session) return;

    try {
      setError(null);

      // Synchronize pending activity before submission.
      if (syncRef.current) {
        await syncRef.current.flush();
      }

      await endSession(session.id, 0, 0);

      await submitAssignment(submission.id);

      setSession(null);
      setSubmission(null);
      setSelectedAssignment(null);

      setWords(0);
      setQueueSize(0);

      setScreen("assignments");
    } catch (err: any) {
      console.error("Assignment submission failed:", err);
      console.error("Backend response:", err?.response?.data);

      setError(
        "Failed to submit assignment. Please try again."
      );
    }
  }

  return (
    <div style={styles.container}>
      <AppHeader
        authenticated={authenticated}
        onLogout={() => void handleLogout()}
        logoutInProgress={isLoggingOut}
      />

      {error && (
        <div style={styles.error}>
          {error}

          <button
            type="button"
            onClick={() => setError(null)}
            style={styles.dismissError}
          >
            ×
          </button>
        </div>
      )}

      {screen === "login" && (
        <LoginScreen onLogin={handleLogin} />
      )}

      {screen === "assignments" && (
        <AssignmentListScreen
          assignments={assignments}
          onOpen={handleOpenAssignment}
          user={currentUser()}
        />
      )}

      {screen === "consent" && selectedAssignment && (
        <ConsentScreen
          assignmentTitle={selectedAssignment.title}
          onContinue={handleStartWriting}
          onBack={() => {
            setError(null);
            setScreen("assignments");
          }}
        />
      )}

      {screen === "writing" && selectedAssignment && (
        <WritingScreen
          assignment={{
            id: selectedAssignment.id,
            title: selectedAssignment.title,
          }}
          status={status}
          words={words}
          queueSize={queueSize}
          onSubmit={handleSubmit}
        />
      )}

      <LogoutWarning
        visible={showWarning && authenticated}
        countdown={countdown}
        onStayLoggedIn={stayLoggedIn}
        onLogout={() => void handleLogout()}
      />
    </div>
  );
}
