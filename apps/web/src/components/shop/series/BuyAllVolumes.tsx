"use client";

import type { SeriesVolume } from "@shelfwise/shared";
import { useId, useState } from "react";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Button } from "@/components/ui/Button";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { formatVolumeNumbers } from "@/lib/series/format-volume-numbers";
import { pickVolumeEditions } from "@/lib/series/pick-volume-editions";
import { seriesLanguages } from "@/lib/series/series-languages";
import { cn } from "@/lib/utils";

import { useSeriesOwned } from "./use-series-owned";

/**
 * Says what it leaves out and why. Fixed book prices, so the total is just the sum.
 */
export function BuyAllVolumes({ slug, volumes }: { slug: string; volumes: SeriesVolume[] }) {
  const languages = seriesLanguages(volumes);
  const [language, setLanguage] = useState(languages[0] ?? "en");
  const owned = useSeriesOwned(slug);
  const cart = useCartActions();
  const name = useId();
  const t = useT();
  const lang = useLang();

  if (volumes.length < 2) return null;
  const {
    picks,
    unavailable,
    owned: skipped,
  } = pickVolumeEditions(volumes, language, owned.positions);
  const total = picks.reduce((sum, b) => sum + b.priceCents, 0);

  return (
    <section
      aria-label={t("buyAll.label")}
      className="grid gap-3 rounded-md border border-line bg-surface p-4 sm:max-w-md"
    >
      {languages.length > 1 && (
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">{t("buyAll.language")}</legend>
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
              {t(`filter.lang.${l}`)}
            </label>
          ))}
        </fieldset>
      )}
      <Button
        type="button"
        onClick={() => void cart.addMany(picks)}
        disabled={picks.length === 0 || !owned.ready}
      >
        {picks.length === 0
          ? t("buyAll.nothing")
          : t(
              picks.length === volumes.length
                ? "buyAll.addAll"
                : picks.length === 1
                  ? "buyAll.add.one"
                  : "buyAll.add.other",
              { count: picks.length, total: formatCents(total) },
            )}
      </Button>
      {(skipped.length > 0 || unavailable.length > 0) && (
        <p className="text-sm text-ink-muted">
          {skipped.length > 0 && t("buyAll.owned", { numbers: formatVolumeNumbers(skipped, lang) })}
          {unavailable.length > 0 &&
            t(skipped.length > 0 ? "buyAll.alsoUnavailable" : "buyAll.unavailable", {
              numbers: formatVolumeNumbers(unavailable, lang),
              language: t(`language.${language}`),
            })}
        </p>
      )}
    </section>
  );
}
