import type { SupportTopic } from "@shelfwise/shared";

import { authFieldClass } from "@/components/auth/auth-styles";
import { cn } from "@/lib/utils";

export const ORDER_TOPICS: readonly SupportTopic[] = [
  "ORDER_QUESTION",
  "NOT_ARRIVED",
  "WRONG_BOOK",
  "DAMAGED",
  "PAYMENT",
];

export const MAX_FILES = 3;

/** The first invalid field in this order gets focus. */
export const FOCUS_ORDER = ["orderNumber", "name", "email", "message"] as const;

export const selectClass = cn(authFieldClass, "w-full appearance-none border pr-10");

export const textareaClass =
  "min-h-[6.5rem] rounded-none border-ink/50 bg-surface/70 px-3.5 py-3 text-[0.9375rem] pointer-coarse:text-base leading-relaxed transition-[border-color,background-color] duration-[180ms] focus-visible:border-ink focus-visible:bg-surface focus-visible:ring-0 aria-invalid:border-vermilion-deep aria-invalid:focus-visible:ring-0";
