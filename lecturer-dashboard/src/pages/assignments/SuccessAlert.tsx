
import { CheckCircle2, X } from "lucide-react";

interface SuccessAlertProps {
  message: string;
  onClose: () => void;
}

export default function SuccessAlert({
  message,
  onClose,
}: SuccessAlertProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-[var(--success)]"
    >
      <CheckCircle2 size={18} className="shrink-0" />

      <span>{message}</span>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="ml-auto rounded-lg p-1 transition hover:bg-emerald-500/15"
      >
        <X size={16} />
      </button>
    </div>
  );
}
