"use client";

import { useT } from "@/i18n/client/use-t";

import { SectionLabel } from "../SectionLabel";
import { FIELDS } from "./discovery.constants";
import type { DiscoverySource, Feature } from "./discovery.types";
import { DiscoveryCarousel } from "./DiscoveryCarousel";
import { DiscoveryEmpty } from "./DiscoveryEmpty";
import { DiscoveryPlaceholder } from "./DiscoveryPlaceholder";
import { useDiscoveryCarousel } from "./useDiscoveryCarousel";

export function DiscoveryFrame({
  n,
  source,
  features = [],
}: {
  n: number;
  source: DiscoverySource | null;
  features?: Feature[];
}) {
  const t = useT();
  const carousel = useDiscoveryCarousel(features.length);

  return (
    <section
      aria-labelledby="ed-discovery-title"
      data-ed-dir={carousel.dir}
      style={{ backgroundColor: FIELDS[carousel.index % FIELDS.length] }}
      className="@container relative grid content-start gap-4 overflow-hidden p-6 text-[#171714] transition-[background-color] duration-(--motion-tone) ease-page sm:p-8 lg:min-h-[clamp(23rem,50dvh,28rem)]"
    >
      <SectionLabel
        n={n}
        aside={
          source && (
            <span className="text-xs font-semibold uppercase">
              {t(
                source === "personal" ? "edition.discovery.personal" : "edition.discovery.curated",
              )}
            </span>
          )
        }
      >
        {t("edition.discovery.label")}
      </SectionLabel>

      {source === null ? (
        <DiscoveryPlaceholder />
      ) : features.length === 0 ? (
        <DiscoveryEmpty />
      ) : (
        <DiscoveryCarousel features={features} carousel={carousel} />
      )}
    </section>
  );
}
