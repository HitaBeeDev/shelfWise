"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { DiscoveryCarouselState } from "./useDiscoveryCarousel";

export function DiscoverySteps({
  carousel: { index, total, go },
}: {
  carousel: DiscoveryCarouselState;
}) {
  const t = useT();
  return (
    <span className="flex gap-2">
      {(["prev", "next"] as const).map((d) => (
        <button
          key={d}
          type="button"
          disabled={total < 2}
          aria-label={t(d === "prev" ? "edition.discovery.prev" : "edition.discovery.next")}
          onClick={() => go(index + (d === "prev" ? -1 : 1), d)}
          className="group/step grid size-11 place-items-center rounded-full border-2 border-[#171714] transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-[#171714] hover:text-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714] disabled:opacity-40"
        >
          <Arrow
            direction={d === "prev" ? "left" : "right"}
            className={cn(
              "transition-[translate] duration-(--motion-fast) ease-page",
              d === "prev" ? "group-hover/step:-translate-x-1" : "group-hover/step:translate-x-1",
            )}
          />
        </button>
      ))}
    </span>
  );
}
