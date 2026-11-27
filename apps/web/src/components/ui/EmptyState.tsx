import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  /** A button or link, e.g. "Clear filters". */
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

/** Every list renders this when it has nothing to show. */
export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-md border border-dashed border-line-strong px-6 py-12 text-center",
        className,
      )}
    >
      <div aria-hidden className="text-ink-muted">
        {icon ?? (
          <svg viewBox="0 0 48 48" className="size-12">
            {/* three books leaning on a shelf */}
            <path d="M6 40h36" stroke="currentColor" strokeWidth="2" />
            <rect
              x="11"
              y="14"
              width="6"
              height="26"
              rx="1"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <rect
              x="19"
              y="10"
              width="7"
              height="30"
              rx="1"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M29 16l6-2 6 24-6 2z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <h3 className="font-serif text-xl text-ink">{title}</h3>
      {description && <p className="max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
