import { cn } from "@/lib/utils";

/** Draws itself in when `drawn`, so "Added" reads as a little confirmation. */
export function AddedCheck({ drawn }: { drawn: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0">
      <path
        d="M3 8.5l3.2 3L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        pathLength={1}
        className={cn(
          "transition-[stroke-dashoffset] delay-100 duration-300 ease-page [stroke-dasharray:1]",
          drawn ? "[stroke-dashoffset:0] starting:[stroke-dashoffset:1]" : "[stroke-dashoffset:1]",
        )}
      />
    </svg>
  );
}
