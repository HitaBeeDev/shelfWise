import { cn } from "@/lib/utils";

const ROTATE = { right: "", down: "rotate-90", left: "rotate-180", up: "-rotate-90" } as const;

/**
 * The one arrow of the Shelfwise vocabulary: a 2px stroke with square ends, drawn on a
 * 16px grid. Every arrow on the home page and in the masthead is this one, so links,
 * panels, moods and the scroll cue speak the same graphic language. Decorative.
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
