import { T } from "@/i18n/client/T";
import { pad2 } from "@/lib/pad2";
import { cn } from "@/lib/utils";

import { Arrow } from "../Arrow";

interface PanelIndexRowProps {
  position: number;
  genreName: string;
  ranked: boolean;
  on: boolean;
}

/**
 * Number left; right, the arrow at rest, which turns down and gives way to the genre as
 * the panel opens. Never shared with the details.
 */
export function PanelIndexRow({ position, genreName, ranked, on }: PanelIndexRowProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-between gap-3 px-4 pt-1 text-xs font-bold tabular-nums",
        ranked ? "h-12" : "h-10",
      )}
    >
      {ranked ? (
        // The rank: what the chart says, never what the reader picked. Selection only
        // recolours it (vermilion → lime) and lifts it a touch.
        <span data-scroll="rise" className="flex items-baseline gap-2">
          <span
            className={cn(
              "inline-block origin-bottom-left text-[1.75rem] leading-none font-black tracking-[-0.05em]",
              "transition-[scale,color] duration-[260ms] ease-page",
              on ? "scale-[1.2] text-lime" : "text-lime lg:text-vermilion",
            )}
          >
            {pad2(position + 1)}
          </span>
        </span>
      ) : (
        <span>{pad2(position + 1)}</span>
      )}
      <span className="relative flex min-w-0 items-center justify-end">
        <span
          title={genreName}
          className={cn(
            "truncate uppercase transition-[opacity,translate] ease-page",
            on
              ? "delay-(--motion-reveal-delay) duration-(--motion-standard)"
              : "duration-(--motion-exit) lg:absolute lg:right-0 lg:translate-x-2 lg:opacity-0",
          )}
        >
          {ranked && <T k="home.index.badge" />}
          {ranked && " · "}
          {genreName}
        </span>
        <Arrow
          className={cn(
            "hidden size-3.5 transition-[translate,opacity,rotate] duration-(--motion-fast) ease-page lg:block",
            on
              ? "absolute right-0 rotate-90 opacity-0"
              : "group-focus-within/panel:translate-x-(--hover-nudge) group-hover/panel:translate-x-(--hover-nudge)",
          )}
        />
      </span>
    </div>
  );
}
