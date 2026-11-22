"use client";

import type { SeriesVolume } from "@shelfwise/shared";
import { useId, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { formatVolumeNumbers, pickVolumeEditions, seriesLanguages } from "@/lib/series";
import { cn } from "@/lib/utils";

import { useSeriesOwned } from "./use-series-owned";

const LANGUAGE = { en: "English", de: "Deutsch" } as const;

/**
 * ★ "Buy all volumes" (CHECKLIST 25.5): one in-stock edition of every volume the reader
 * doesn't own yet, in the language they pick (paperback first), into the cart in one go.
 * Says what it leaves out and why. Fixed book prices, so the total is just the sum.
 */
export function BuyAllVolumes({ slug, volumes }: { slug: string; volumes: SeriesVolume[] }) {
  const languages = seriesLanguages(volumes);
  const [language, setLanguage] = useState(languages[0] ?? "en");
  const owned = useSeriesOwned(slug);
  const cart = useCartActions();
  const name = useId();

  if (volumes.length < 2) return null;
  const {
    picks,
    unavailable,
    owned: skipped,
  } = pickVolumeEditions(volumes, language, owned.positions);
  const total = picks.reduce((sum, b) => sum + b.priceCents, 0);

  return (
    <section
      aria-label="Buy all volumes"
      className="grid gap-3 rounded-md border border-line bg-surface p-4 sm:max-w-md"
    >
      {languages.length > 1 && (
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Language</legend>
          {languages.map((l) => (
            <label
              key={l}
              className={cn(
                "cursor-pointer rounded-full border border-line-strong px-3 py-1 text-sm text-ink",
                "has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-ring",
              )}
            >
              <input
                type="radio"
                name={name}
                value={l}
                checked={language === l}
                onChange={() => setLanguage(l)}
                className="sr-only"
              />
              {LANGUAGE[l]}
            </label>
          ))}
        </fieldset>
      )}
      <Button
        type="button"
        onClick={() => cart.addMany(picks)}
        disabled={picks.length === 0 || !owned.ready}
      >
        {picks.length === 0
          ? "Nothing left to add"
          : `Add ${picks.length === volumes.length ? "all " : ""}${picks.length} ${
              picks.length === 1 ? "volume" : "volumes"
            } to cart · ${formatCents(total)}`}
      </Button>
      {(skipped.length > 0 || unavailable.length > 0) && (
        <p className="text-sm text-ink-muted">
          {skipped.length > 0 && `Leaves out ${formatVolumeNumbers(skipped)}: you own them. `}
          {unavailable.length > 0 &&
            `${skipped.length > 0 ? "And" : "Leaves out"} ${formatVolumeNumbers(unavailable)}: not in stock in ${LANGUAGE[language]}.`}
        </p>
      )}
    </section>
  );
}
