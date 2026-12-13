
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
    <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
      <CheckCircle2 size={18} />

      <span>{message}</span>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="ml-auto rounded-lg p-1 transition hover:bg-emerald-500/10"
      >
        <X size={16} />
      </button>
    </div>
  );
}
