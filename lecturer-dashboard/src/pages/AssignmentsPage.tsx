
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";

import DashboardLayout from "../components/DashboardLayout";
import {
  Api,
  type Assignment,
  type AssignmentPayload,
} from "../lib/api";

import AssignmentHeader from "./assignments/AssignmentHeader";
import AssignmentFilters from "./assignments/AssignmentFilters";
import AssignmentList from "./assignments/AssignmentList";
import AssignmentFormModal from "./assignments/AssignmentFormModal";
import SuccessAlert from "./assignments/SuccessAlert";

import {
  type AssignmentForm,
  type AssignmentStatus,
  emptyForm,
  getStatus,
  assignmentToForm,
  toIso,
} from "./assignments/assignmentUtils";

export default function AssignmentsPage() {
  const [showAllAssignments, setShowAllAssignments] = useState(false);
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<AssignmentStatus>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] =
    useState<Assignment | null>(null);

  const [form, setForm] = useState<AssignmentForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Load assignments
  const loadAssignments = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const response = await Api.assignments();

        const data = Array.isArray(response)
          ? response
          : response?.results || [];

        setAssignments(data);
      } catch (err: any) {
        setError(
          err?.response?.data?.detail ||
            err?.message ||
            "Failed to load assignments."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  // Automatically dismiss success message
  useEffect(() => {
    if (!successMessage) return;

    const timeout = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [successMessage]);

  // Filter and sort assignments
  const filteredAssignments = useMemo(() => {
    const query = search.toLowerCase().trim();

    return assignments
      .filter((assignment) => {
        const status = getStatus(assignment.status);

        const matchesFilter =
          activeFilter === "ALL" || status === activeFilter;

        const matchesSearch = [
          assignment.title,
          assignment.course,
          assignment.assignment_code,
        ].some((value) =>
          (value || "").toLowerCase().includes(query)
        );

        return matchesFilter && matchesSearch;
      })
      .sort(
        (a, b) =>
          new Date(b.start_time).getTime() -
          new Date(a.start_time).getTime()
      );
  }, [assignments, activeFilter, search]);

  // Display only the three latest matching assignments
  const visibleAssignments = useMemo(
  () =>
    showAllAssignments
      ? filteredAssignments
      : filteredAssignments.slice(0, 3),
  [filteredAssignments, showAllAssignments]
);

  // Open create modal
  const openCreateModal = () => {
    setEditingAssignment(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  // Open edit modal
  const openEditModal = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setForm(assignmentToForm(assignment));
    setFormError("");
    setModalOpen(true);
  };

  // Close modal
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setFormError("");
  };

  // Update form
  const updateForm = (
    field: keyof AssignmentForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Validate form
  const validateForm = () => {
    if (!form.title.trim()) {
      return "Assignment title is required.";
    }

    if (!form.assignment_code.trim()) {
      return "Assignment code is required.";
    }

    if (!form.course.trim()) {
      return "Course is required.";
    }

    if (!form.start_time) {
      return "Start date and time are required.";
    }

    if (!form.deadline) {
      return "Deadline is required.";
    }

    const start = new Date(form.start_time).getTime();
    const deadline = new Date(form.deadline).getTime();

    if (Number.isNaN(start) || Number.isNaN(deadline)) {
      return "Please enter valid assignment dates.";
    }

    if (deadline <= start) {
      return "The deadline must be after the start date.";
    }

    const totalMarks = Number(form.total_marks);

    if (
      !form.total_marks ||
      !Number.isFinite(totalMarks) ||
      totalMarks <= 0
    ) {
      return "Total marks must be greater than zero.";
    }

    if (!Number.isInteger(totalMarks)) {
      return "Total marks must be a whole number.";
    }

    const minWords = Number(form.min_words);
    const maxWords = Number(form.max_words);

    if (!Number.isInteger(minWords) || minWords < 0) {
      return "Minimum words must be zero or a positive whole number.";
    }

    if (!Number.isInteger(maxWords) || maxWords < 0) {
      return "Maximum words must be zero or a positive whole number.";
    }

    if (maxWords > 0 && maxWords < minWords) {
      return "Maximum word count cannot be lower than minimum word count.";
    }

    if (!form.allowed_file_type.trim()) {
      return "Allowed file type is required.";
    }

    return "";
  };

  // Create or update assignment
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError("");

    const payload: AssignmentPayload = {
      title: form.title.trim(),
      assignment_code: form.assignment_code.trim(),
      course: form.course.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),

      start_time: toIso(form.start_time)!,
      deadline: toIso(form.deadline)!,

      total_marks: Number(form.total_marks),
      min_words: Number(form.min_words),
      max_words: Number(form.max_words),

      allowed_file_type: form.allowed_file_type,
      status: form.status,
    };

    try {
      if (editingAssignment) {
        await Api.updateAssignment(editingAssignment.id, payload);
        setSuccessMessage("Assignment updated successfully.");
      } else {
        await Api.createAssignment(payload);
        setSuccessMessage("Assignment created successfully.");
      }

      setModalOpen(false);
      setForm(emptyForm);
      setEditingAssignment(null);

      await loadAssignments(true);
    } catch (err: any) {
      const data = err?.response?.data;

      const message =
        data?.detail ||
        (
          typeof data === "object" && data
            ? Object.entries(data)
                .map(([field, messages]) =>
                  `${field}: ${
                    Array.isArray(messages)
                      ? messages.join(", ")
                      : String(messages)
                  }`
                )
                .join(" | ")
            : null
        ) ||
        err?.message ||
        "Unable to save assignment.";

      setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  // Navigate to assignment details
  const handleView = (id: Assignment["id"]) => {
    navigate(`/assignments/${id}`);
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-5 text-[var(--text-primary)] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-5">

          <AssignmentHeader
            refreshing={refreshing}
            onRefresh={() => loadAssignments(true)}
            onCreate={openCreateModal}
          />

          <SuccessAlert
            message={successMessage}
            onClose={() => setSuccessMessage("")}
          />

          <section className="overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
            <AssignmentFilters
              search={search}
              setSearch={setSearch}
              activeFilter={activeFilter}
              setActiveFilter={setActiveFilter}
            />

            <div className="border-t border-[var(--border-primary)]">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Assignments
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {showAllAssignments
                      ? "All matching assignments"
                      : "Your three latest assignments"}
                  </p>
                </div>

                <span className="rounded-lg bg-[var(--bg-tertiary)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  {visibleAssignments.length} / {filteredAssignments.length}
                </span>
              </div>

              <AssignmentList
                assignments={visibleAssignments}
                loading={loading}
                error={error}
                search={search}
                activeFilter={activeFilter}
                onRetry={() => loadAssignments()}
                onCreate={openCreateModal}
                onView={handleView}
                onEdit={openEditModal}
              />

              {!loading && !error && filteredAssignments.length > 3 && (
                <div className="border-t border-[var(--border-primary)] p-3">
                  <button
                    type="button"
                    onClick={() => setShowAllAssignments((previous) => !previous)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
                  >
                    {showAllAssignments ? (
                      <>
                        Show less
                        <ChevronUp size={16} />
                      </>
                    ) : (
                      <>
                        View all {filteredAssignments.length} assignments
                        <ChevronDown size={16} />
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </section>

          <footer className="flex items-center justify-between border-t border-[var(--border-primary)] pt-4 text-xs text-[var(--text-muted)]">
            <span>DocuSphere</span>
            <span>
              {visibleAssignments.length} of {filteredAssignments.length} matching
            </span>
          </footer>
        </div>

        <AssignmentFormModal
          open={modalOpen}
          editingAssignment={editingAssignment}
          form={form}
          saving={saving}
          formError={formError}
          onClose={closeModal}
          onSubmit={handleSubmit}
          updateForm={updateForm}
        />
      </div>
    </DashboardLayout>
  );
}
