import { cn } from "@/lib/utils";

export function FollowToggleIcon({ following }: { following: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0 overflow-visible">
      <path
        d="M8 2.5v11M2.5 8h11"
        stroke="currentColor"
        strokeWidth="1.8"
        className={cn(
          "origin-center transition-[opacity,rotate] duration-200 ease-page motion-reduce:transition-none",
          following ? "rotate-90 opacity-0" : "rotate-0 opacity-100",
        )}
      />
      <path
        d="M3 8.5l3.2 3L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        pathLength={1}
        className={cn(
          "transition-[stroke-dashoffset] duration-200 ease-page [stroke-dasharray:1] motion-reduce:transition-none",
          following ? "delay-75 [stroke-dashoffset:0]" : "[stroke-dashoffset:1]",
        )}
      />
    </svg>
  );
}
