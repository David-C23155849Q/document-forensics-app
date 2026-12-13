
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import { useNavigate } from "react-router-dom";

import DashboardLayout from "../components/DashboardLayout";
import {
  Api,
  type Assignment,
  type AssignmentPayload,
} from "../lib/api";

import AssignmentHeader from "./assignments/AssignmentHeader";
import AssignmentStats from "./assignments/AssignmentStats";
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
  const navigate = useNavigate();

  // Assignment data
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Error and success messages
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Search and filters
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<AssignmentStatus>("ALL");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] =
    useState<Assignment | null>(null);

  // Form state
  const [form, setForm] = useState<AssignmentForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // --------------------------------------------------
  // LOAD ASSIGNMENTS
  // --------------------------------------------------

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

  // --------------------------------------------------
  // SUCCESS MESSAGE AUTO-DISMISS
  // --------------------------------------------------

  useEffect(() => {
    if (!successMessage) return;

    const timeout = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [successMessage]);

  // --------------------------------------------------
  // FILTER ASSIGNMENTS
  // --------------------------------------------------

  const filteredAssignments = useMemo(() => {
    const query = search.toLowerCase().trim();

    return assignments.filter((assignment) => {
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
    });
  }, [assignments, activeFilter, search]);

  // --------------------------------------------------
  // ASSIGNMENT STATISTICS
  // --------------------------------------------------

  const statistics = useMemo(
    () => ({
      total: assignments.length,

      active: assignments.filter(
        (assignment) =>
          getStatus(assignment.status) === "ACTIVE"
      ).length,

      scheduled: assignments.filter(
        (assignment) =>
          getStatus(assignment.status) === "SCHEDULED"
      ).length,

      submissions: assignments.reduce(
        (total, assignment) =>
          total + Number(assignment.submission_count || 0),
        0
      ),
    }),
    [assignments]
  );

  // --------------------------------------------------
  // OPEN CREATE MODAL
  // --------------------------------------------------

  const openCreateModal = () => {
    setEditingAssignment(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  // --------------------------------------------------
  // OPEN EDIT MODAL
  // --------------------------------------------------

  const openEditModal = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setForm(assignmentToForm(assignment));
    setFormError("");
    setModalOpen(true);
  };

  // --------------------------------------------------
  // CLOSE MODAL
  // --------------------------------------------------

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setFormError("");
  };

  // --------------------------------------------------
  // UPDATE FORM
  // --------------------------------------------------

  const updateForm = (
    field: keyof AssignmentForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // --------------------------------------------------
  // FORM VALIDATION
  // --------------------------------------------------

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

    if (
      Number.isNaN(start) ||
      Number.isNaN(deadline)
    ) {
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

    if (
      !Number.isInteger(minWords) ||
      minWords < 0
    ) {
      return "Minimum words must be zero or a positive whole number.";
    }

    if (
      !Number.isInteger(maxWords) ||
      maxWords < 0
    ) {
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

  // --------------------------------------------------
  // CREATE / UPDATE ASSIGNMENT
  // --------------------------------------------------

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
        await Api.updateAssignment(
          editingAssignment.id,
          payload
        );

        setSuccessMessage(
          "Assignment updated successfully."
        );
      } else {
        await Api.createAssignment(payload);

        setSuccessMessage(
          "Assignment created successfully."
        );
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

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  const handleView = (id: Assignment["id"]) => {
    navigate(`/assignments/${id}`);
  };

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[#080b12] px-4 py-6 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-8">

          <AssignmentHeader
            refreshing={refreshing}
            onRefresh={() => loadAssignments(true)}
            onCreate={openCreateModal}
          />

          <SuccessAlert
            message={successMessage}
            onClose={() => setSuccessMessage("")}
          />

          <AssignmentStats statistics={statistics} />

          {/* DocuSphere information */}
          <section className="rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-500/10 to-purple-500/5 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                <span className="text-lg font-bold">D</span>
              </div>

              <div>
                <h3 className="font-semibold text-white">
                  DocuSphere Academic Monitoring
                </h3>

                <p className="mt-1 text-sm leading-relaxed text-gray-400">
                  Monitor document-production evidence,
                  editing activity and review student
                  submissions through the DocuSphere workspace.
                </p>
              </div>
            </div>
          </section>

          {/* Assignment list */}
          <section>
            <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111722]">

              <AssignmentFilters
                search={search}
                setSearch={setSearch}
                activeFilter={activeFilter}
                setActiveFilter={setActiveFilter}
              />

              <AssignmentList
                assignments={filteredAssignments}
                loading={loading}
                error={error}
                search={search}
                activeFilter={activeFilter}
                onRetry={() => loadAssignments()}
                onCreate={openCreateModal}
                onView={handleView}
                onEdit={openEditModal}
              />

            </div>
          </section>

          {/* Footer */}
          <footer className="border-t border-white/[0.07] pt-5 text-xs text-gray-500">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span>DocuSphere Academic Workspace</span>

              <span>
                {filteredAssignments.length} of {assignments.length} assignments displayed
              </span>
            </div>
          </footer>

        </div>

        {/* Create / Edit Modal */}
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
