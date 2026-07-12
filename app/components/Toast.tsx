import { useEffect } from "react";

export type ToastMessage = {
  id: string;
  title: string;
  description: string;
  tone: "success" | "error";
};

interface ToastProps extends ToastMessage {
  onDismiss: (id: string) => void;
}

export default function Toast({
  id,
  title,
  description,
  tone,
  onDismiss,
}: ToastProps) {
  useEffect(() => {
    const timeout = window.setTimeout(() => onDismiss(id), 5000);
    return () => window.clearTimeout(timeout);
  }, [id, onDismiss]);

  const isSuccess = tone === "success";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`toast-notification flex items-start gap-3 rounded-2xl border p-4 shadow-xl ${
        isSuccess
          ? "border-emerald-200 bg-white text-emerald-950"
          : "border-red-200 bg-white text-red-950"
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          isSuccess ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
        }`}
      >
        {isSuccess ? "✓" : "!"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{title}</p>
        <p className="mt-0.5 truncate text-sm text-gray-600">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label={`Dismiss ${title}`}
        className="-mr-1 -mt-1 rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="size-4" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
