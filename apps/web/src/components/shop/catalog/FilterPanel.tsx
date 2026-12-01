"use client";

import { AGE_RANGES, type CatalogFacets, deliveryEstimate } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { type FormEvent, type ReactElement, useId } from "react";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useLang, useT } from "@/i18n/client";
import type { MessageKey, Vars } from "@/i18n/messages";
import { useCurrentMinute } from "@/lib/use-current-minute";
import { cn } from "@/lib/utils";

import { useCatalogNavigation } from "./CatalogNavigation";
import { FacetPicker } from "./FacetPicker";

interface Option {
  label: MessageKey | { msg: MessageKey; vars: Vars } | ReactElement;
  /** URL params this option sets; `undefined` clears them. */
  params: Record<string, string | undefined>;
}

const FORMAT: Option[] = [
  { label: "filter.anyFormat", params: { format: undefined } },
  { label: "format.PAPERBACK.label", params: { format: "PAPERBACK" } },
  { label: "format.HARDCOVER.label", params: { format: "HARDCOVER" } },
];
const LANGUAGE: Option[] = [
  { label: "filter.anyLanguage", params: { language: undefined } },
  { label: "filter.lang.en", params: { language: "en" } },
  { label: "filter.lang.de", params: { language: "de" } },
];
const LENGTH: Option[] = [
  { label: "filter.anyLength", params: { pagesMin: undefined, pagesMax: undefined } },
  { label: "filter.short", params: { pagesMin: undefined, pagesMax: "199" } },
  { label: "filter.medium", params: { pagesMin: "200", pagesMax: "400" } },
  { label: "filter.long", params: { pagesMin: "401", pagesMax: undefined } },
];
const since = (year: string): Option => ({
  label: { msg: "filter.since", vars: { year } },
  params: { after: year },
});
const PUBLISHED: Option[] = [
  { label: "filter.anyYear", params: { after: undefined } },
  since("2020"),
  since("2010"),
  since("2000"),
];
const AGE: Option[] = [
  { label: "filter.anyAge", params: { age: undefined } },
  ...Object.keys(AGE_RANGES).map((age) => ({ label: `age.${age}` as MessageKey, params: { age } })),
];
const EDITION: Option[] = [
  { label: "filter.anyEdition", params: { edition: undefined } },
  { label: "filter.signed", params: { edition: "signed" } },
  { label: "filter.special", params: { edition: "special" } },
];
const stars = (n: string): Option => ({
  label: { msg: "filter.starsUp", vars: { n } },
  params: { rating: n },
});
const RATING: Option[] = [
  { label: "filter.anyRating", params: { rating: undefined } },
  stars("4"),
  stars("3"),
];

function RadioGroup({ legend, options }: { legend: MessageKey; options: Option[] }) {
  const t = useT();
  const text = (label: Option["label"]) =>
    typeof label === "string" ? t(label) : "msg" in label ? t(label.msg, label.vars) : label;
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const name = useId();
  const selected =
    options.find((o) =>
      Object.entries(o.params).every(([k, v]) => (searchParams.get(k) ?? undefined) === v),
    ) ?? options[0];

  return (
    <fieldset className="grid gap-1">
      <legend className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {t(legend)}
      </legend>
      {options.map((option, index) => (
        <label
          key={index}
          className={cn(
            "flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm text-ink hover:bg-surface-sunken pointer-coarse:min-h-11",
            "has-checked:bg-surface-sunken has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-ring",
          )}
        >
          <input
            type="radio"
            name={name}
            checked={option === selected}
            onChange={() => setParams(option.params)}
            className="size-3.5 accent-accent pointer-coarse:size-5"
          />
          {text(option.label)}
        </label>
      ))}
    </fieldset>
  );
}

function PriceRange() {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const min = searchParams.get("priceMin") ?? "";
  const max = searchParams.get("priceMax") ?? "";
  const t = useT();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => {
      const raw = data.get(key);
      const value = typeof raw === "string" ? raw.trim() : "";
      return value === "" ? undefined : value;
    };
    setParams({ priceMin: read("priceMin"), priceMax: read("priceMax") });
  };

  return (
    // key: reset the inputs when the URL changes (e.g. "Clear filters").
    <form
      key={`${min}-${max}`}
      onSubmit={submit}
      className="grid gap-2"
      aria-label={t("filter.priceRange")}
    >
      <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {t("filter.price")}
      </p>
      <div className="flex items-center gap-2">
        <Input
          name="priceMin"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          placeholder={t("filter.min")}
          aria-label={t("filter.minLabel")}
          defaultValue={min}
          className="h-9 pointer-coarse:h-11"
        />
        <span aria-hidden className="text-ink-muted">
          –
        </span>
        <Input
          name="priceMax"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          placeholder={t("filter.max")}
          aria-label={t("filter.maxLabel")}
          defaultValue={max}
          className="h-9 pointer-coarse:h-11"
        />
      </div>
      <Button type="submit" variant="secondary" size="sm" className="pointer-coarse:h-11">
        {t("filter.applyPrice")}
      </Button>
    </form>
  );
}

/**
 * Delivery timeframe (CHECKLIST 25.4). Every book in stock ships on the same rule
 * (`deliveryEstimate`), so the choice is "arrives by <date>" (in stock) or any book,
 * unavailable ones included. The date is the browser's: the page is cached.
 */
function DeliveryGroup() {
  const minute = useCurrentMinute();
  const lang = useLang();
  const t = useT();
  let arrives = t("filter.readyToShip");
  if (minute !== null) {
    const { latest } = deliveryEstimate(new Date(minute), "STANDARD");
    arrives = t("filter.arrivesBy", { date: formatDayRange(latest, latest, lang) });
  }
  return (
    <RadioGroup
      legend="filter.delivery"
      options={[
        { label: <>{arrives}</>, params: { inStock: undefined } },
        { label: "filter.anyTime", params: { inStock: "false" } },
      ]}
    />
  );
}

/** Every catalog filter. Each change updates the URL (and so the server-rendered results). */
export function FilterPanel({ facets, className }: { facets: CatalogFacets; className?: string }) {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const t = useT();

  return (
    <div className={cn("grid gap-6", className)}>
      <DeliveryGroup />
      <Checkbox
        className="pointer-coarse:min-h-11 pointer-coarse:items-center"
        label={t("filter.awardWinners")}
        checked={searchParams.get("award") === "won"}
        onChange={(e) => setParams({ award: e.currentTarget.checked ? "won" : undefined })}
      />
      <FacetPicker
        legend={t("filter.author")}
        noun="authors"
        options={facets.authors.map((a) => ({ value: a.slug, label: a.name, count: a.count }))}
        selected={searchParams.get("author")}
        onSelect={(author) => setParams({ author })}
      />
      <RadioGroup legend="filter.format" options={FORMAT} />
      <RadioGroup legend="filter.language" options={LANGUAGE} />
      <PriceRange />
      <RadioGroup legend="filter.length" options={LENGTH} />
      <RadioGroup legend="filter.published" options={PUBLISHED} />
      <RadioGroup legend="filter.rating" options={RATING} />
      <FacetPicker
        legend={t("filter.publisher")}
        noun="publishers"
        options={facets.publishers.map((p) => ({ value: p.name, label: p.name, count: p.count }))}
        selected={searchParams.get("publisher")}
        onSelect={(publisher) => setParams({ publisher })}
      />
      <RadioGroup legend="filter.age" options={AGE} />
      <RadioGroup legend="filter.edition" options={EDITION} />
    </div>
  );
}
