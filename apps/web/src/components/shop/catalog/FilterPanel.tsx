"use client";

import { AGE_RANGES, type CatalogFacets, deliveryEstimate } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { type FormEvent, type ReactNode, useId } from "react";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useCurrentMinute } from "@/lib/use-current-minute";
import { cn } from "@/lib/utils";

import { useCatalogNavigation } from "./CatalogNavigation";
import { FacetPicker } from "./FacetPicker";

interface Option {
  label: ReactNode;
  /** URL params this option sets; `undefined` clears them. */
  params: Record<string, string | undefined>;
}

const FORMAT: Option[] = [
  { label: "Any format", params: { format: undefined } },
  { label: "Paperback", params: { format: "PAPERBACK" } },
  { label: "Hardcover", params: { format: "HARDCOVER" } },
];
const LANGUAGE: Option[] = [
  { label: "Any language", params: { language: undefined } },
  { label: "English", params: { language: "en" } },
  { label: "Deutsch", params: { language: "de" } },
];
const LENGTH: Option[] = [
  { label: "Any length", params: { pagesMin: undefined, pagesMax: undefined } },
  { label: "Short (under 200 pages)", params: { pagesMin: undefined, pagesMax: "199" } },
  { label: "Medium (200–400)", params: { pagesMin: "200", pagesMax: "400" } },
  { label: "Long (over 400)", params: { pagesMin: "401", pagesMax: undefined } },
];
const PUBLISHED: Option[] = [
  { label: "Any year", params: { after: undefined } },
  { label: "Since 2020", params: { after: "2020" } },
  { label: "Since 2010", params: { after: "2010" } },
  { label: "Since 2000", params: { after: "2000" } },
];
const AGE: Option[] = [
  { label: "Any age", params: { age: undefined } },
  ...Object.entries(AGE_RANGES).map(([age, range]) => ({ label: range.label, params: { age } })),
];
const EDITION: Option[] = [
  { label: "Any edition", params: { edition: undefined } },
  { label: "Signed copies", params: { edition: "signed" } },
  { label: "Special editions", params: { edition: "special" } },
];
const RATING: Option[] = [
  { label: "Any rating", params: { rating: undefined } },
  { label: "4★ and up", params: { rating: "4" } },
  { label: "3★ and up", params: { rating: "3" } },
];

function RadioGroup({ legend, options }: { legend: string; options: Option[] }) {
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
        {legend}
      </legend>
      {options.map((option, index) => (
        <label
          key={index}
          className={cn(
            "flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm text-ink hover:bg-surface-sunken",
            "has-checked:bg-surface-sunken has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-ring",
          )}
        >
          <input
            type="radio"
            name={name}
            checked={option === selected}
            onChange={() => setParams(option.params)}
            className="size-3.5 accent-accent"
          />
          {option.label}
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
    <form key={`${min}-${max}`} onSubmit={submit} className="grid gap-2" aria-label="Price range">
      <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Price (€)</p>
      <div className="flex items-center gap-2">
        <Input
          name="priceMin"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          placeholder="Min"
          aria-label="Minimum price in euros"
          defaultValue={min}
          className="h-9"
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
          placeholder="Max"
          aria-label="Maximum price in euros"
          defaultValue={max}
          className="h-9"
        />
      </div>
      <Button type="submit" variant="secondary" size="sm">
        Apply price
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
  let arrives = "Ready to ship";
  if (minute !== null) {
    const { latest } = deliveryEstimate(new Date(minute), "STANDARD");
    arrives = `Arrives by ${formatDayRange(latest, latest)}`;
  }
  return (
    <RadioGroup
      legend="Delivery"
      options={[
        { label: arrives, params: { inStock: undefined } },
        { label: "Any time, incl. unavailable", params: { inStock: "false" } },
      ]}
    />
  );
}

/** Every catalog filter. Each change updates the URL (and so the server-rendered results). */
export function FilterPanel({ facets, className }: { facets: CatalogFacets; className?: string }) {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();

  return (
    <div className={cn("grid gap-6", className)}>
      <DeliveryGroup />
      <Checkbox
        label="Award winners"
        checked={searchParams.get("award") === "won"}
        onChange={(e) => setParams({ award: e.currentTarget.checked ? "won" : undefined })}
      />
      <FacetPicker
        legend="Author"
        noun="authors"
        options={facets.authors.map((a) => ({ value: a.slug, label: a.name, count: a.count }))}
        selected={searchParams.get("author")}
        onSelect={(author) => setParams({ author })}
      />
      <RadioGroup legend="Format" options={FORMAT} />
      <RadioGroup legend="Language" options={LANGUAGE} />
      <PriceRange />
      <RadioGroup legend="Length" options={LENGTH} />
      <RadioGroup legend="Published" options={PUBLISHED} />
      <RadioGroup legend="Rating" options={RATING} />
      <FacetPicker
        legend="Publisher"
        noun="publishers"
        options={facets.publishers.map((p) => ({ value: p.name, label: p.name, count: p.count }))}
        selected={searchParams.get("publisher")}
        onSelect={(publisher) => setParams({ publisher })}
      />
      <RadioGroup legend="Age" options={AGE} />
      <RadioGroup legend="Edition" options={EDITION} />
    </div>
  );
}
