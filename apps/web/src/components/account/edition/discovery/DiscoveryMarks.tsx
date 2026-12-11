"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { Feature } from "./discovery.types";
import type { DiscoveryCarouselState } from "./useDiscoveryCarousel";

export function DiscoveryMarks({
  features,
  carousel: { index, go },
}: {
  features: Feature[];
  carousel: DiscoveryCarouselState;
}) {
  const t = useT();
  return (
    <span className="hidden items-center gap-1 @xs:flex">
      {features.map(({ book }, i) => (
        <button
          key={book.id}
          type="button"
          aria-label={t("edition.discovery.goto", { n: i + 1, title: book.title })}
          aria-current={i === index ? "true" : undefined}
          onClick={() => go(i, i > index ? "next" : "prev")}
          className="group/mark grid h-8 w-4 place-items-center focus-visible:outline-2 focus-visible:outline-[#171714]"
        >
          <span
            className={cn(
              "h-1 w-full origin-left bg-[#171714] transition-[opacity,scale] duration-[250ms] ease-page motion-reduce:transition-none",
              i === index ? "opacity-100" : "scale-x-75 opacity-30 group-hover/mark:opacity-60",
            )}
          />
        </button>
      ))}
    </span>
  );
}
