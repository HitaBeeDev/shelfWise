"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

const variants = {
  neutral: "border-line bg-surface text-ink",
  success: "border-success/40 bg-success-soft text-ink",
  error: "border-danger/40 bg-danger-soft text-ink",
} as const;

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: keyof typeof variants;
  /** ms; 0 keeps it until dismissed. Defaults to 5000. */
  duration?: number;
  /** e.g. "Undo" for a removed cart item. */
  action?: { label: string; onClick: () => void };
}

interface ToastItem extends ToastOptions {
  id: number;
}

const ToastContext = createContext<((options: ToastOptions) => number) | null>(null);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((options: ToastOptions) => {
    const id = nextId++;
    // Newest last; keep at most 3 on screen.
    setToasts((current) => [...current.slice(-2), { ...options, id }]);
    return id;
  }, []);

  const value = useMemo(() => toast, [toast]);
  const t = useT();

  return (
    <ToastContext value={value}>
      {children}
      <ol
        aria-label={t("ui.notifications")}
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </ol>
    </ToastContext>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const { id, title, description, variant = "neutral", duration = 5000, action } = toast;
  const t = useT();

  useEffect(() => {
    if (duration === 0) return;
    // onDismiss is stable, so new toasts don't restart the timers of older ones.
    const timer = setTimeout(() => onDismiss(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onDismiss]);

  return (
    <li
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "pointer-events-auto flex w-full items-start gap-3 rounded-md border p-4 shadow-md",
        "translate-y-0 opacity-100 transition-[translate,opacity] duration-300 ease-page",
        "motion-reduce:transition-none starting:translate-y-3 starting:opacity-0",
        variants[variant],
      )}
    >
      <div className="grid flex-1 gap-0.5">
        <p className="text-sm font-semibold">{title}</p>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      {action && (
        <button
          type="button"
          onClick={() => {
            action.onClick();
            onDismiss(id);
          }}
          className="text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label={t("ui.dismiss")}
        className="-m-1 grid size-6 place-items-center rounded-xs text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </li>
  );
}

/** `const toast = useToast(); toast({ title: "Added to cart", variant: "success" })` */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
