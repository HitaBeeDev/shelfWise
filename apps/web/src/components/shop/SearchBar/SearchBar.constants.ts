import type { MessageKey } from "@/i18n/messages/messages.types";
import { cn } from "@/lib/utils";

export const SUGGEST_MIN_LENGTH = 2;
export const PLACEHOLDER_MS = 4500;
/** If a search never lands (offline, stopped), the button frees itself after this. */
export const SUBMIT_RESET_MS = 6000;
export const DEBOUNCE_MS = 200;

export const GROUP_TITLES = {
  example: "search.group.example",
  recent: "search.group.recent",
  popular: "search.group.popular",
} as const satisfies Record<string, MessageKey>;

export const SEARCH_FORM_CLASSES = cn(
  "w-full border bg-surface",
  "transition-[border-color,box-shadow] duration-[160ms] ease-emphasis",
);

export const variants = {
  hero: {
    form: cn(
      "flex h-14 items-center gap-2 rounded-full border-ink/25 pr-1.5 pl-5",
      "shadow-[0_1px_2px_rgb(var(--shadow-color)/0.06),0_8px_24px_-16px_rgb(var(--shadow-color)/0.25)] hover:border-ink/45",
      "focus-within:border-accent focus-within:shadow-[0_12px_32px_-12px_rgb(var(--shadow-color)/0.25)] focus-within:ring-4 focus-within:ring-accent/10",
    ),
    row: "",
    icon: "size-[1.125rem]",
    input: "text-[1.0625rem]",
    actions: "",
    button: "grid size-11 place-items-center rounded-full",
  },
  editorial: {
    form: cn(
      "flex h-14 items-center gap-3 rounded-none border-2 border-ink bg-surface pr-0 pl-4",
      "transition-[box-shadow,translate] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
      "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)]",
      "focus-within:-translate-x-1 focus-within:-translate-y-1 focus-within:shadow-[6px_6px_0_var(--color-vermilion)]",
    ),
    row: "",
    icon: "size-5 text-ink",
    input: "text-[1.0625rem] font-medium",
    actions: "self-stretch",
    button: "grid h-full w-14 place-items-center rounded-none hover:bg-vermilion hover:text-ink",
  },
  catalog: {
    form: cn(
      "group/cs relative flex h-12 items-center gap-2.5 rounded-none border-ink bg-surface pr-0 pl-4",
      "transition-[box-shadow] duration-(--motion-standard) ease-page focus-within:shadow-[inset_0_0_0_1px_var(--color-ink)]",
      "after:pointer-events-none after:absolute after:inset-x-[-1px] after:-bottom-[5px] after:h-0.5 after:origin-left after:scale-x-0 after:bg-vermilion",
      "after:transition-transform after:duration-(--motion-fast) after:ease-page focus-within:after:scale-x-100 focus-within:after:duration-(--motion-standard)",
    ),
    row: "",
    icon: "size-[1.125rem] text-ink",
    input: "text-[0.9375rem] pointer-coarse:text-base",
    actions: "self-stretch",
    button: cn(
      "grid h-full w-12 place-items-center rounded-none bg-ink text-paper hover:bg-lime hover:text-[#171714]",
      "duration-(--motion-standard) ease-page group-focus-within/cs:bg-lime group-focus-within/cs:text-[#171714]",
    ),
  },
  compact: {
    form: cn(
      "flex h-10 items-center rounded-none border-2 border-ink pr-0 pl-3",
      "transition-[box-shadow,translate] duration-(--motion-fast) ease-page",
      "focus-within:-translate-x-0.5 focus-within:-translate-y-0.5 focus-within:shadow-[3px_3px_0_var(--color-vermilion)]",
    ),
    row: "",
    icon: "size-4 text-ink",
    input: "text-sm pointer-coarse:text-base",
    actions: "self-stretch",
    button: "grid h-full w-10 place-items-center rounded-none hover:bg-vermilion hover:text-ink",
  },
} as const;

export const drafts = new Map<string, string>();

export const draftListeners = new Set<(key: string) => void>();
