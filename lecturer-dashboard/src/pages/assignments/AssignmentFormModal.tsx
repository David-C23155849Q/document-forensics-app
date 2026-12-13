
import type { FormEvent } from "react";
import {
  X,
  Plus,
  Loader2,
  AlertCircle,
} from "lucide-react";

import type { Assignment } from "../../lib/api";

import {
  type AssignmentForm,
  inputClass,
  labelClass,
} from "./assignmentUtils";

interface AssignmentFormModalProps {
  open: boolean;
  editingAssignment: Assignment | null;
  form: AssignmentForm;
  saving: boolean;
  formError: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  updateForm: (field: keyof AssignmentForm, value: string) => void;
}

export default function AssignmentFormModal({
  open,
  editingAssignment,
  form,
  saving,
  formError,
  onClose,
  onSubmit,
  updateForm,
}: AssignmentFormModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          onClose();
        }
      }}
    >
      <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#111722] shadow-2xl">
        {/* Modal header */}
        <div className="flex items-center justify-between border-b border-white/[0.07] p-5">
          <div>
            <h2 className="text-xl font-bold text-white">
              {editingAssignment
                ? "Edit assignment"
                : "Create assignment"}
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Configure the assignment details below.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close assignment form"
            className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5">
            {/* Form error */}
            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <span>{formError}</span>
              </div>
            )}

            {/* Title and code */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Assignment title *
                </label>

                <input
                  value={form.title}
                  onChange={(event) =>
                    updateForm("title", event.target.value)
                  }
                  placeholder="e.g. Database Management Assignment 1"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Assignment code *
                </label>

                <input
                  value={form.assignment_code}
                  onChange={(event) =>
                    updateForm("assignment_code", event.target.value)
                  }
                  placeholder="e.g. CUITM408-A1-2026"
                  required
                  className={inputClass}
                />
              </div>
            </div>

            {/* Course */}
            <div>
              <label className={labelClass}>Course *</label>

              <input
                value={form.course}
                onChange={(event) =>
                  updateForm("course", event.target.value)
                }
                placeholder="e.g. CUITM 408 - Internet of Things"
                required
                className={inputClass}
              />
            </div>

            {/* Description */}
            <div>
              <label className={labelClass}>Description</label>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                rows={3}
                placeholder="Provide a short overview of the assignment..."
                className={`${inputClass} resize-y`}
              />
            </div>

            {/* Instructions */}
            <div>
              <label className={labelClass}>
                Detailed instructions
              </label>

              <textarea
                value={form.instructions}
                onChange={(event) =>
                  updateForm("instructions", event.target.value)
                }
                rows={5}
                placeholder="Explain the tasks, requirements, submission expectations and any other instructions..."
                className={`${inputClass} resize-y`}
              />
            </div>

            {/* Dates */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Start date and time *
                </label>

                <input
                  type="datetime-local"
                  value={form.start_time}
                  onChange={(event) =>
                    updateForm("start_time", event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Submission deadline *
                </label>

                <input
                  type="datetime-local"
                  value={form.deadline}
                  onChange={(event) =>
                    updateForm("deadline", event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>
            </div>

            {/* Marks and file type */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Total marks *
                </label>

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.total_marks}
                  onChange={(event) =>
                    updateForm("total_marks", event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Allowed file type *
                </label>

                <select
                  value={form.allowed_file_type}
                  onChange={(event) =>
                    updateForm("allowed_file_type", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="docx">
                    Microsoft Word (.docx)
                  </option>

                  <option value="doc">
                    Microsoft Word (.doc)
                  </option>

                  <option value="pdf">
                    PDF (.pdf)
                  </option>

                  <option value="docx,pdf">
                    Word or PDF
                  </option>
                </select>
              </div>
            </div>

            {/* Word count limits */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Minimum word count
                </label>

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.min_words}
                  onChange={(event) =>
                    updateForm("min_words", event.target.value)
                  }
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-gray-500">
                  Use 0 if there is no minimum.
                </p>
              </div>

              <div>
                <label className={labelClass}>
                  Maximum word count
                </label>

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.max_words}
                  onChange={(event) =>
                    updateForm("max_words", event.target.value)
                  }
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-gray-500">
                  Use 0 if there is no maximum.
                </p>
              </div>
            </div>

            {/* Status */}
            <div>
              <label className={labelClass}>
                Assignment status *
              </label>

              <select
                value={form.status}
                onChange={(event) =>
                  updateForm("status", event.target.value)
                }
                className={inputClass}
              >
                <option value="DRAFT">Draft</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="ACTIVE">Active</option>
                <option value="CLOSED">Closed</option>
                <option value="ARCHIVED">Archived</option>
              </select>

              <p className="mt-2 text-xs text-gray-500">
                Draft assignments are hidden from students by your
                current backend queryset.
              </p>
            </div>
          </div>

          {/* Modal actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] p-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Plus size={17} />

                  {editingAssignment
                    ? "Save changes"
                    : "Create assignment"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
