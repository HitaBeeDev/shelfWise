import type { TOAST_VARIANTS } from "./toast-variants";

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: keyof typeof TOAST_VARIANTS;
  /** ms; 0 keeps it until dismissed. Defaults to 5000. */
  duration?: number;
  action?: { label: string; onClick: () => void };
}

export interface ToastItem extends ToastOptions {
  id: number;
}
