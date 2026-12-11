"use client";

import { Arrow } from "@/components/shop/home/Arrow";

export function QuietAction({
  onClick,
  icon,
  children,
}: {
  onClick: () => void;
  icon: "plus" | "arrow";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className="group/act inline-flex h-9 items-center gap-2 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span className="underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) group-hover/act:decoration-current">
        {children}
      </span>
      {icon === "plus" ? (
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-3.5 transition-[rotate] duration-(--motion-fast) ease-page group-hover/act:rotate-90"
        >
          <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      ) : (
        <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/act:translate-x-(--hover-nudge)" />
      )}
    </button>
  );
}
