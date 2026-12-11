import { cn } from "@/lib/utils";

export function SearchIcon({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={cn("shrink-0 text-ink-muted", className)}>
      <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
