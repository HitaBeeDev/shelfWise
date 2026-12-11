"use client";

import type { CatalogFacets } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";

import { Checkbox } from "@/components/ui/Checkbox";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { useCatalogNavigation } from "../CatalogNavigation/use-catalog-navigation";
import { FacetPicker } from "../FacetPicker/FacetPicker";
import { DeliveryGroup } from "./DeliveryGroup";
import { AGE, EDITION, FORMAT, LANGUAGE, LENGTH, PUBLISHED, RATING } from "./filter-options";
import { FILTER_PANEL_CSS } from "./filter-panel-css";
import { Group } from "./Group";
import { PriceRange } from "./PriceRange";
import { RadioGroup } from "./RadioGroup";
import { Section } from "./Section";

/**
 * Two halves that say what they search (D11): Open Library filters cover every book; the
 * shop's simulated-data filters only cover books already in the shop.
 */
export function FilterPanel({ facets, className }: { facets: CatalogFacets; className?: string }) {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const t = useT();

  return (
    <div className={cn("grid border-b border-ink/20", className)}>
      <style href="filter-panel" precedence="default">
        {FILTER_PANEL_CSS}
      </style>
      <Section title="filter.section.live" note="filter.section.liveNote" first />
      <RadioGroup legend="filter.format" options={FORMAT} open />
      <RadioGroup legend="filter.language" options={LANGUAGE} open />
      <RadioGroup legend="filter.published" options={PUBLISHED} />
      <Group title={t("filter.author")} open={searchParams.has("author")}>
        <FacetPicker
          legend={t("filter.author")}
          noun="authors"
          options={facets.authors.map((a) => ({ value: a.slug, label: a.name, count: a.count }))}
          selected={searchParams.get("author")}
          onSelect={(author) => setParams({ author })}
        />
      </Group>
      <Group title={t("filter.publisher")} open={searchParams.has("publisher")}>
        <FacetPicker
          legend={t("filter.publisher")}
          noun="publishers"
          options={facets.publishers.map((p) => ({ value: p.name, label: p.name, count: p.count }))}
          selected={searchParams.get("publisher")}
          onSelect={(publisher) => setParams({ publisher })}
        />
      </Group>

      <Section title="filter.section.shop" note="filter.section.shopNote" />
      <DeliveryGroup />
      <div className="border-t border-ink/20 py-2.5">
        <Checkbox
          className="pointer-coarse:min-h-11 pointer-coarse:items-center"
          label={t("filter.awardWinners")}
          checked={searchParams.get("award") === "won"}
          onChange={(e) => setParams({ award: e.currentTarget.checked ? "won" : undefined })}
        />
      </div>
      <PriceRange />
      <RadioGroup legend="filter.length" options={LENGTH} />
      <RadioGroup legend="filter.rating" options={RATING} />
      <RadioGroup legend="filter.age" options={AGE} />
      <RadioGroup legend="filter.edition" options={EDITION} />
    </div>
  );
}
