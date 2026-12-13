
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

// Attach the add-in authentication token.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("addin_access_token");

  console.log("REQUEST:", config.url);
  console.log("TOKEN EXISTS:", Boolean(token));

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Login
export async function login(username: string, password: string) {
  const { data } = await api.post("/auth/login/", {
    username,
    password,
  });

  if (!data.access || typeof data.access !== "string") {
    throw new Error(
      "Login succeeded but no valid access token was returned."
    );
  }

  localStorage.setItem("addin_access_token", data.access);
  localStorage.setItem("addin_user", JSON.stringify(data.user));

  return data.user;
}

// Logout
export function logout() {
  localStorage.removeItem("addin_access_token");
  localStorage.removeItem("addin_user");
}

// Authentication status
export function isAuthenticated() {
  const token = localStorage.getItem("addin_access_token");

  return Boolean(
    token &&
    token !== "undefined" &&
    token !== "null"
  );
}

// Current user
export function currentUser() {
  const raw = localStorage.getItem("addin_user");

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem("addin_user");
    return null;
  }
}

// Fetch assignments
export async function fetchMyAssignments() {
  const { data } = await api.get("/assignments/");
  return data.results ?? data;
}

// Start submission
export async function startSubmission(assignmentId: number) {
  const { data } = await api.post("/submissions/", {
    assignment: assignmentId,
  });

  return data;
}

// Start tracking session
export async function startSession(submissionId: number) {
  const { data } = await api.post("/sessions/start/", {
    submission_id: submissionId,
    device_info: navigator.userAgent,
  });

  return data;
}

// End tracking session
export async function endSession(
  sessionId: number,
  activeSeconds: number,
  idleSeconds: number
) {
  const { data } = await api.post(`/sessions/${sessionId}/end/`, {
    active_seconds: activeSeconds,
    idle_seconds: idleSeconds,
  });

  return data;
}

// Synchronize events and snapshots
export async function syncBatch(payload: {
  submission_id: number;
  events: Record<string, unknown>[];
  snapshots: Record<string, unknown>[];
  client_timestamp: string;
  client_id: string;
}) {
  const { data } = await api.post("/sync/", payload);
  return data;
}

// Submit assignment
export async function submitAssignment(submissionId: number) {
  const { data } = await api.post(
    `/submissions/${submissionId}/submit/`
  );

  return data;
}
