
import type { Assignment } from "../../lib/api";

export type AssignmentStatus =
  | "ALL"
  | "ACTIVE"
  | "SCHEDULED"
  | "DRAFT"
  | "CLOSED"
  | "ARCHIVED";

export type AssignmentForm = {
  title: string;
  assignment_code: string;
  course: string;
  description: string;
  instructions: string;
  start_time: string;
  deadline: string;
  total_marks: string;
  min_words: string;
  max_words: string;
  allowed_file_type: string;
  status: string;
};

export const emptyForm: AssignmentForm = {
  title: "",
  assignment_code: "",
  course: "",
  description: "",
  instructions: "",
  start_time: "",
  deadline: "",
  total_marks: "100",
  min_words: "0",
  max_words: "0",
  allowed_file_type: "docx",
  status: "DRAFT",
};

export const filters: AssignmentStatus[] = [
  "ALL",
  "ACTIVE",
  "SCHEDULED",
  "DRAFT",
  "CLOSED",
  "ARCHIVED",
];

export const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#0b1019] px-4 py-3 text-sm text-white outline-none transition focus:border-indigo-500";

export const labelClass =
  "mb-2 block text-sm font-medium text-gray-300";

export function toLocalInput(value?: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60000);

  return localDate.toISOString().slice(0, 16);
}

export function toIso(value: string) {
  return value ? new Date(value).toISOString() : null;
}

export function getStatus(status?: string) {
  return (status || "DRAFT").toUpperCase();
}

export function formatDate(value?: string | null) {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function getStatusStyle(status: string) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

    case "SCHEDULED":
      return "bg-blue-500/10 text-blue-400 border-blue-500/20";

    case "CLOSED":
      return "bg-orange-500/10 text-orange-400 border-orange-500/20";

    case "ARCHIVED":
      return "bg-gray-500/10 text-gray-400 border-gray-500/20";

    default:
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  }
}

export function assignmentToForm(
  assignment: Assignment
): AssignmentForm {
  return {
    title: assignment.title || "",
    assignment_code: assignment.assignment_code || "",
    course: assignment.course || "",
    description: assignment.description || "",
    instructions: assignment.instructions || "",
    start_time: toLocalInput(assignment.start_time),
    deadline: toLocalInput(assignment.deadline),
    total_marks: String(assignment.total_marks ?? 100),
    min_words: String(assignment.min_words ?? 0),
    max_words: String(assignment.max_words ?? 0),
    allowed_file_type: assignment.allowed_file_type || "docx",
    status: getStatus(assignment.status),
  };
}
