import { cn } from "@/lib/utils";

/** Decorative: the text always says "Gift-wrapped". */
export function GiftIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      className={cn("size-3.5 shrink-0", className)}
    >
      <rect x="2" y="6" width="12" height="8" rx="1" />
      <path d="M1.5 4h13v2h-13zM8 4v10M8 4C6.5 1.5 4 2 4.5 3.5 5 4 8 4 8 4zm0 0c1.5-2.5 4-2 3.5-.5C11 4 8 4 8 4z" />
    </svg>
  );
}
