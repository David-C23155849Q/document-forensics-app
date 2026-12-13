
import { styles } from "../../styles/styles";

interface Assignment {
  id: number | string;
  title: string;
  course?: string;
  deadline?: string;
  status?: string;
}

interface AssignmentListScreenProps {
  assignments: Assignment[];
  onOpen: (assignment: Assignment) => void;
  user: {
    first_name?: string;
    username?: string;
  } | null;
}

export default function AssignmentListScreen({
  assignments,
  onOpen,
  user,
}: AssignmentListScreenProps) {
  return (
    <div>
      <h2 style={styles.h2}>My Assignments</h2>

      <p style={styles.muted}>
        Welcome, {user?.first_name || user?.username || "Student"}
      </p>

      {assignments.map((assignment) => (
        <div key={assignment.id} style={styles.card}>
          <p style={{ fontWeight: 600 }}>{assignment.title}</p>

          <p style={styles.muted}>
            {assignment.course || "Course not specified"}
          </p>

          <p style={styles.muted}>
            Deadline:{" "}
            {assignment.deadline
              ? new Date(assignment.deadline).toLocaleDateString()
              : "Not specified"}
          </p>

          <p style={styles.muted}>
            Status: {assignment.status || "Unknown"}
          </p>

          <button
            type="button"
            style={styles.button}
            onClick={() => onOpen(assignment)}
          >
            Open Assignment
          </button>
        </div>
      ))}

      {assignments.length === 0 && (
        <p style={styles.muted}>No assignments available.</p>
      )}
    </div>
  );
}
