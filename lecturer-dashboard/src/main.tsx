
import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import "./index.css";

import { currentUser } from "./lib/api";

import AssignmentDetailPage from "./pages/AssignmentDetailPage";
import AssignmentsPage from "./pages/AssignmentsPage";
import LoginPage from "./pages/LoginPage";
import SubmissionForensicPage from "./pages/SubmissionForensicPage";

import InvestigationOverview from "./pages/submission-forensic/sections/InvestigationOverview";
import ActivityTimelineScreen from "./pages/submission-forensic/sections/ActivityTimelineScreen";
import DocumentExaminationScreen from "./pages/submission-forensic/sections/DocumentExaminationScreen";
import DocumentComparisonScreen from "./pages/submission-forensic/sections/DocumentComparisonScreen";
import DocumentPlaybackScreen from "./pages/submission-forensic/sections/DocumentPlaybackScreen";
import ActivityAnalyticsScreen from "./pages/submission-forensic/sections/ActivityAnalyticsScreen";
import InvestigationOverviewScreen from "./pages/submission-forensic/sections/InvestigationOverviewScreen";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const user = currentUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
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
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
