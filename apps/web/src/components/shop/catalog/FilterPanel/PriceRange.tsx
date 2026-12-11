"use client";

import { useSearchParams } from "next/navigation";
import { type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

import { useCatalogNavigation } from "../CatalogNavigation/use-catalog-navigation";
import { Group } from "./Group";

export function PriceRange() {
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
