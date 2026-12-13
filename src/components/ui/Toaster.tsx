"use client";

import { useToastStore, type ToastKind } from "../../lib/store/toast-store";

const DOT: Record<ToastKind, string> = {
  info: "bg-vellum",
  success: "bg-[#5BD39A]",
  error: "bg-[#FF7A63]",
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-3 top-16 z-50 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className="pointer-events-auto flex animate-toast-in items-start gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-vellum shadow-panel"
        >
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[t.kind]}`} aria-hidden />
          <p className="flex-1">{t.message}</p>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss"
            className="-m-1 rounded p-1 text-vellum/60 hover:text-vellum"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
