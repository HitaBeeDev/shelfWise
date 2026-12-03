"use client";

import { AGE_RANGES, type CatalogFacets, deliveryEstimate } from "@shelfwise/shared";
import { useSearchParams } from "next/navigation";
import { type FormEvent, type ReactElement, type ReactNode, useId } from "react";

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

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The groups open and close with their height animated (::details-content, with
 * interpolate-size): opening 240ms with the contents settling 4px, closing 180ms with
 * them fading first (100ms). Browsers without it simply open and close.
 */
const CSS = `
[data-filter-group] { interpolate-size: allow-keywords; }
@media (prefers-reduced-motion: no-preference) {
  [data-filter-group]::details-content {
    block-size: 0; overflow: clip;
    transition: block-size 180ms ${EASE}, content-visibility 180ms allow-discrete;
  }
  [data-filter-group][open]::details-content { block-size: auto; transition-duration: 240ms; }
  [data-filter-group] > [data-filter-body] { transition: opacity 240ms ${EASE}, translate 240ms ${EASE}; }
  [data-filter-group]:not([open]) > [data-filter-body] { opacity: 0; translate: 0 -4px; transition-duration: 100ms; }
}
`;

/**
 * One filter group as a collapsible editorial section: a small heavy uppercase heading on
 * a hairline, a plus that turns into a minus. Open by default when it's a common choice or
 * already in use, so a set filter is never hidden.
 */
function Group({
  title,
  open,
  children,
}: {
  title: ReactNode;
  open: boolean;
  children: ReactNode;
}) {
  return (
    <details data-filter-group="" open={open} className="group/fg border-t border-ink/20">
      <summary className="flex h-10 cursor-pointer list-none items-center justify-between text-[0.6875rem] font-black tracking-[0.12em] uppercase focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="relative size-2.5">
          <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
          <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-[scale] duration-(--motion-standard) ease-page group-open/fg:scale-y-0" />
        </span>
      </summary>
      <div data-filter-body="" className="pb-4">
        {children}
      </div>
    </details>
  );
}

function RadioGroup({
  legend,
  options,
  open = false,
}: {
  legend: MessageKey;
  options: Option[];
  /** Open even while nothing is chosen in it. */
  open?: boolean;
}) {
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
    <Group title={t(legend)} open={open || selected !== options[0]}>
      <fieldset className="grid gap-0.5">
        <legend className="sr-only">{t(legend)}</legend>
        {options.map((option, index) => (
          <label
            key={index}
            className={cn(
              // Quiet rows: only the control shows the choice (a round ink dot); hover is a
              // faint field and the label leans 2px.
              "group/opt flex min-h-8 cursor-pointer items-center gap-2.5 px-2.5 text-sm text-ink transition-colors duration-(--motion-fast) hover:bg-ink/5 pointer-coarse:min-h-11",
              "has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ink",
            )}
          >
            <input
              type="radio"
              name={name}
              checked={option === selected}
              onChange={() => setParams(option.params)}
              // A round radio (checkboxes stay square): an ink ring whose centre fills with an
              // ink dot when chosen (180ms).
              className="size-3.5 shrink-0 appearance-none rounded-full border-[1.5px] border-current bg-paper shadow-[inset_0_0_0_7px_var(--color-paper)] transition-[box-shadow,background-color] duration-(--motion-fast) ease-page checked:bg-ink checked:shadow-[inset_0_0_0_2.5px_var(--color-paper)] pointer-coarse:size-5"
            />
            <span className="transition-[translate] duration-(--motion-fast) ease-page group-hover/opt:translate-x-0.5">
              {text(option.label)}
            </span>
          </label>
        ))}
      </fieldset>
    </Group>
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
    <Group title={t("filter.price")} open={min !== "" || max !== ""}>
      <form
        key={`${min}-${max}`}
        onSubmit={submit}
        className="grid gap-2"
        aria-label={t("filter.priceRange")}
      >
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
            className="h-9 rounded-none border-ink/60 pointer-coarse:h-11"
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
            className="h-9 rounded-none border-ink/60 pointer-coarse:h-11"
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          className="rounded-none border-2 border-ink bg-transparent font-bold tracking-[0.02em] uppercase hover:bg-lime pointer-coarse:h-11"
        >
          {t("filter.applyPrice")}
        </Button>
      </form>
    </Group>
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
      open
      options={[
        { label: <>{arrives}</>, params: { inStock: undefined } },
        { label: "filter.anyTime", params: { inStock: "false" } },
      ]}
    />
  );
}

/** A half of the panel: a small heading and one line saying what its filters search. */
function Section({
  title,
  note,
  first = false,
}: {
  title: MessageKey;
  note: MessageKey;
  first?: boolean;
}) {
  const t = useT();
  return (
    <div className={cn("grid gap-1 pb-3", first ? "pt-1" : "mt-3 border-t-2 border-ink pt-4")}>
      <p className="text-[0.6875rem] font-black tracking-[0.12em] uppercase">{t(title)}</p>
      <p className="text-xs text-pretty text-ink-muted">{t(note)}</p>
    </div>
  );
}

/**
 * ★ Every catalog filter, in two halves that say what they search (D11): format, language,
 * year, author and publisher are asked of Open Library, so they filter every book; delivery,
 * awards, price, length, rating, age and edition are Shelfwise's simulated shop data, so
 * they show the books already in the shop (and the results say so). Each change updates the
 * URL (and so the server-rendered results).
 */
export function FilterPanel({ facets, className }: { facets: CatalogFacets; className?: string }) {
  const searchParams = useSearchParams();
  const { setParams } = useCatalogNavigation();
  const t = useT();

  return (
    <div className={cn("grid border-b border-ink/20", className)}>
      <style href="filter-panel" precedence="default">
        {CSS}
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
