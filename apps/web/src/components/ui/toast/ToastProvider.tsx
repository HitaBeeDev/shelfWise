"use client";

import { type ReactNode, useCallback, useMemo, useState } from "react";

import { useT } from "@/i18n/client/use-t";

import type { ToastItem, ToastOptions } from "./toast.types";
import { ToastContext } from "./toast-context";
import { ToastCard } from "./ToastCard";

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
