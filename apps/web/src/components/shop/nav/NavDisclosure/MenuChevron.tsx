import { cn } from "@/lib/utils";

interface MenuChevronProps {
  open: boolean;
  paper: boolean;
  className?: string;
}

export function MenuChevron({ open, paper, className }: MenuChevronProps) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      className={cn(
        "size-3 text-ink-muted transition-[rotate,color] ease-page group-hover/menu:text-ink",
        paper ? "duration-(--motion-fast)" : "duration-(--motion-hover)",
        open && "rotate-180 text-ink",
        className,
      )}
    >
      <path
        d="M3 4.5l3 3 3-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    </svg>
  );
}
