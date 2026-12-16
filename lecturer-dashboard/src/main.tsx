
import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider } from "./context/ThemeContext";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import "./index.css";

import { currentUser } from "./lib/api";

// Lazy-loaded pages
const AssignmentDetailPage = lazy(
  () => import("./pages/AssignmentDetailPage")
);

const AssignmentsPage = lazy(
  () => import("./pages/AssignmentsPage")
);

const LoginPage = lazy(
  () => import("./pages/LoginPage")
);

const SubmissionForensicPage = lazy(
  () => import("./pages/SubmissionForensicPage")
);

// Lazy-loaded investigation screens
const InvestigationOverviewScreen = lazy(
  () => import("./pages/submission-forensic/sections/InvestigationOverviewScreen")
);

const ActivityTimelineScreen = lazy(
  () => import("./pages/submission-forensic/sections/ActivityTimelineScreen")
);

const DocumentExaminationScreen = lazy(
  () => import("./pages/submission-forensic/sections/DocumentExaminationScreen")
);

const DocumentComparisonScreen = lazy(
  () => import("./pages/submission-forensic/sections/DocumentComparisonScreen")
);

const DocumentPlaybackScreen = lazy(
  () => import("./pages/submission-forensic/sections/DocumentPlaybackScreen")
);

const ActivityAnalyticsScreen = lazy(
  () => import("./pages/submission-forensic/sections/ActivityAnalyticsScreen")
);

// TRACE AI investigation screen
const TraceAIScreen = lazy(
  () => import("./pages/submission-forensic/sections/TraceAIScreen")
);

// SETTINGS PAGE
const SettingsPage = lazy(
  () => import("./pages/SettingsPage")
);

function RequireAuth({ children }: { children: React.ReactNode }) {
  const user = currentUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />

        <p className="text-sm text-slate-400">
          Loading DocuSphere...
        </p>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/"
            element={
              <RequireAuth>
                <AssignmentsPage />
              </RequireAuth>
            }
          />

          <Route
            path="/assignments/:id"
            element={
              <RequireAuth>
                <AssignmentDetailPage />
              </RequireAuth>
            }
          />

          <Route
            path="/settings"
            element={
              <RequireAuth>
                <SettingsPage />
              </RequireAuth>
            }
          />

          <Route
            path="/submissions/:id"
            element={
              <RequireAuth>
                <SubmissionForensicPage />
              </RequireAuth>
            }
          >
            <Route index element={<InvestigationOverviewScreen />} />
            <Route path="timeline" element={<ActivityTimelineScreen />} />
            <Route path="examination" element={<DocumentExaminationScreen />} />
            <Route path="comparison" element={<DocumentComparisonScreen />} />
            <Route path="playback" element={<DocumentPlaybackScreen />} />
            <Route path="analytics" element={<ActivityAnalyticsScreen />} />
            <Route path="trace-ai" element={<TraceAIScreen />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
