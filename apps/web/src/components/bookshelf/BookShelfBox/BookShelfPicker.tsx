"use client";

import { SHELF_STATUSES, type ShelfStatus } from "@shelfwise/shared";

import { buyBoxAction, buyBoxActionLabel } from "@/components/shop/book/buy-box-actions";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { useBookshelf } from "../use-bookshelf/use-bookshelf";
import { useShelfBook } from "../use-bookshelf/use-shelf-book";
import { ShelfIcon } from "./ShelfIcon";

/**
 * A native <select> laid invisibly over the button, so keyboards, screen readers and
 * phones get the platform's own picker.
 */
export function BookShelfPicker({ productId }: { productId: string }) {
  const { data } = useShelfBook(productId);
  const shelf = useBookshelf();
  const t = useT();
  if (!data) return null;
  const entry = data.entry;
  const busy = shelf.add.isPending || shelf.update.isPending;
  // While saving, show the choice just made rather than the old value.
  const chosen = shelf.add.isPending
    ? shelf.add.variables.status
    : shelf.update.isPending
      ? shelf.update.variables.body.status
      : undefined;
  const value = chosen !== undefined ? (chosen ?? "NONE") : entry ? (entry.status ?? "NONE") : "";
  const status = value === "" || value === "NONE" ? null : value;

  const choose = (value: string) => {
    if (value === "") return;
    const status = value === "NONE" ? null : (value as ShelfStatus);
    if (entry) shelf.update.mutate({ id: entry.id, body: { status } });
    else shelf.add.mutate({ productId, status });
  };

  return (
    <div
      title={t(entry ? "picker.on" : "picker.label")}
      className={cn(
        buyBoxAction,
        "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
        status && "text-accent",
      )}
    >
      <ShelfIcon />
      <span aria-hidden className={buyBoxActionLabel}>
        {status ? t(`shelfStatus.${status}`) : t("picker.short")}
      </span>
      <select
        aria-label={t(entry ? "picker.on" : "picker.label")}
        value={value}
        disabled={busy}
        onChange={(event) => choose(event.target.value)}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0 disabled:cursor-wait"
      >
        {!entry && <option value="">{t("picker.add")}</option>}
        {SHELF_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(`shelfStatus.${s}`)}
          </option>
        ))}
        {entry && <option value="NONE">{t("shelf.noStatus")}</option>}
      </select>
    </div>
  );
}
