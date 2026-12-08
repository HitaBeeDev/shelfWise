import { cn } from "@/lib/utils";

const ROTATE = { right: "", down: "rotate-90", left: "rotate-180", up: "-rotate-90" } as const;

/**
 * Every arrow on the home page is this one. Decorative.
 */
export function Arrow({
  direction = "right",
  className,
}: {
  direction?: keyof typeof ROTATE;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className={cn("size-4 shrink-0", ROTATE[direction], className)}
    >
      <path
        d="M2 8h11M9 4l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    </svg>
  );
}
