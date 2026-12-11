"use client";

import type { SavedCartItem } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { SavedLine } from "./SavedLine";

export function SavedForLater({ saved }: { saved: SavedCartItem[] }) {
  const t = useT();
  if (saved.length === 0) return null;
  return (
    <section aria-labelledby="saved-heading" className="grid gap-2">
      <h2 id="saved-heading" className="font-serif text-2xl">
        {t("saved.title")} <span className="text-base text-ink-muted">({saved.length})</span>
      </h2>
      <p className="text-sm text-ink-muted">{t("saved.note")}</p>
      <ul className="divide-y divide-line">
        {saved.map((item) => (
          <SavedLine key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
