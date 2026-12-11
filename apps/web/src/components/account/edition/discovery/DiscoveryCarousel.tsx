"use client";

import { useT } from "@/i18n/client/use-t";

import { BODY } from "./discovery.constants";
import type { Feature } from "./discovery.types";
import { DiscoveryControls } from "./DiscoveryControls";
import { DiscoveryCovers } from "./DiscoveryCovers";
import { DiscoveryHeadline } from "./DiscoveryHeadline";
import { FeatureInfo } from "./FeatureInfo";
import type { DiscoveryCarouselState } from "./useDiscoveryCarousel";

export function DiscoveryCarousel({
  features,
  carousel,
}: {
  features: Feature[];
  carousel: DiscoveryCarouselState;
}) {
  const t = useT();
  const { index, total, turned, stateOf } = carousel;
  const current = features[index];
  return (
    <>
      <div className={BODY}>
        <DiscoveryHeadline />
        <DiscoveryCovers features={features} carousel={carousel} />
        <div style={{ gridArea: "info" }} className="grid min-w-0 self-end @2xl:self-start">
          {features.map((feature, i) => (
            <FeatureInfo key={feature.book.id} feature={feature} state={stateOf(i)} />
          ))}
        </div>
      </div>

      <DiscoveryControls features={features} carousel={carousel} />

      <p aria-live="polite" className="sr-only">
        {turned && current
          ? t("edition.discovery.now", {
              n: index + 1,
              total,
              title: current.book.title,
              author: current.book.authorNames,
            })
          : ""}
      </p>
    </>
  );
}
