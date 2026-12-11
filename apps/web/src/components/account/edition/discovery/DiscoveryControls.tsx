"use client";

import type { KeyboardEvent } from "react";

import { useT } from "@/i18n/client/use-t";

import type { Feature } from "./discovery.types";
import { DiscoveryCounter } from "./DiscoveryCounter";
import { DiscoveryMarks } from "./DiscoveryMarks";
import { DiscoverySteps } from "./DiscoverySteps";
import type { DiscoveryCarouselState } from "./useDiscoveryCarousel";

export function DiscoveryControls({
  features,
  carousel,
}: {
  features: Feature[];
  carousel: DiscoveryCarouselState;
}) {
  const t = useT();
  const { index, total, turned, go } = carousel;
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1, "next");
    else if (e.key === "ArrowLeft") go(index - 1, "prev");
    else return;
    e.preventDefault();
  };

  return (
    <div
      role="group"
      aria-label={t("edition.discovery.controls")}
      onKeyDown={onKeyDown}
      className="mt-auto flex items-center justify-between gap-3 border-t border-[#171714]/80 pt-4"
    >
      <DiscoveryCounter index={index} total={total} turned={turned} />
      <DiscoveryMarks features={features} carousel={carousel} />
      <DiscoverySteps carousel={carousel} />
    </div>
  );
}
