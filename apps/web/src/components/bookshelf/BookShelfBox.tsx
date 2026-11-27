"use client";

import { SHELF_STATUSES, type ShelfStatus } from "@shelfwise/shared";
import { useId } from "react";

import { Select } from "@/components/ui/Select";
import { Link, useFormat, useLang, useRich, useT } from "@/i18n/client";
import { hasMessage } from "@/i18n/messages";
import { routes } from "@/lib/routes";

import { useBookshelf, useShelfBook } from "./use-bookshelf";

/**
 * ★ "You already own this" on the book page (CHECKLIST 25.6), above Add to cart: from a
 * paid order with any edition of this title, or a copy marked owned on the bookshelf.
 * A hint, not a block (a second copy can be a gift). Signed out: nothing.
 */
export function AlreadyOwned({ productId }: { productId: string }) {
  const { data } = useShelfBook(productId);
  const t = useT();
  const rich = useRich();
  const lang = useLang();
  const format = useFormat();
  if (!data) return null;
  const [last] = data.purchases;
  const formatName = (f: string) => {
    const key = `format.${f}.label`;
    if (!hasMessage(key)) return t("owned.book");
    return lang === "en" ? t(key).toLowerCase() : t(key);
  };
  if (!last && !data.entry?.owned) return null;
  return (
    <p
      role="note"
      className="rounded-sm border border-accent/30 bg-accent-soft px-3 py-2 text-sm text-pretty text-ink"
    >
      <span className="font-medium">{t("owned.title")}</span>{" "}
      {last
        ? rich(
            "owned.bought",
            {
              link: (
                <Link
                  href={routes.accountOrder(last.orderNumber)}
                  className="underline underline-offset-2 hover:text-accent"
                />
              ),
            },
            {
              format: formatName(last.format),
              date: format.date(last.orderedAt),
              number: last.orderNumber,
            },
          )
        : t("owned.shelf")}
    </p>
  );
}

/**
 * ★ The book page's bookshelf picker: put the title on the shelf as Want to read /
 * Reading / Read, or change its status. Dates fill in as on the shelf (Reading starts
 * today, Read finishes today); progress, notes and rating live on Account → Bookshelf.
 * Buying doesn't put a book here: that's the reader's call.
 */
export function BookShelfPicker({ productId }: { productId: string }) {
  const { data } = useShelfBook(productId);
  const shelf = useBookshelf();
  const id = useId();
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

  const choose = (value: string) => {
    if (value === "") return;
    const status = value === "NONE" ? null : (value as ShelfStatus);
    if (entry) shelf.update.mutate({ id: entry.id, body: { status } });
    else shelf.add.mutate({ productId, status });
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      <label htmlFor={id} className="text-ink-muted">
        {t(entry ? "picker.on" : "picker.label")}
      </label>
      <Select
        id={id}
        className="w-44"
        value={value}
        disabled={busy}
        onChange={(event) => choose(event.target.value)}
      >
        {!entry && <option value="">{t("picker.add")}</option>}
        {SHELF_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(`shelfStatus.${s}`)}
          </option>
        ))}
        {entry && <option value="NONE">{t("shelf.noStatus")}</option>}
      </Select>
      {entry && (
        <Link
          href={routes.accountBookshelf()}
          className="text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {t("picker.more")}
        </Link>
      )}
    </div>
  );
}
