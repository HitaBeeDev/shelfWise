"use client";

import type { ReactNode } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

interface DialogHeaderProps {
  titleId: string;
  descriptionId: string;
  kicker?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  description?: ReactNode;
  heading: "editorial" | "plain";
  sticky: boolean;
  onClose: () => void;
}

export function DialogHeader(props: DialogHeaderProps) {
  const { titleId, kicker, title, subtitle, description, heading, onClose } = props;
  const t = useT();
  return (
    <header
      className={cn(
        "flex items-start justify-between gap-4 border-b border-line px-6 pt-5 pb-4",
        props.sticky && "sticky top-0 z-10 bg-paper",
      )}
    >
      <div className="grid min-w-0 gap-1">
        {kicker && (
          <p className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase">
            {kicker}
          </p>
        )}
        {heading === "plain" ? (
          <h2
            id={titleId}
            className="text-[1.375rem] leading-tight font-semibold tracking-[-0.02em]"
          >
            {title}
            <span className="text-vermilion">.</span>
          </h2>
        ) : (
          <h2
            id={titleId}
            className="font-editorial text-[1.75rem] leading-[1.05] [overflow-wrap:anywhere] italic"
          >
            {title}
          </h2>
        )}
        {subtitle && (
          <p className="truncate font-editorial text-lg leading-tight text-ink-muted italic">
            {subtitle}
          </p>
        )}
        {description && (
          <p id={props.descriptionId} className="text-sm text-ink-muted">
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={t("common.close")}
        className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center text-ink-muted transition-colors duration-(--motion-fast) hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </header>
  );
}
