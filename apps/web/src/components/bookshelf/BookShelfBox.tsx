"use client";

import { SHELF_STATUSES, type ShelfStatus } from "@shelfwise/shared";

import { buyBoxAction, buyBoxActionLabel } from "@/components/shop/book/buy-box-actions";
import { Link, useFormat, useLang, useRich, useT } from "@/i18n/client";
import { hasMessage } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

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

function ShelfIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0">
      <path
        d="M4 20h16M6 20V5h3v15M10 20V7h3v13M14.5 20l2.4-12.6 2.9.6L17.4 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * ★ The book page's bookshelf picker, a square button beside "Add to cart": put the title
 * on the shelf as Want to read / Reading / Read, or change its status. It is the native
 * <select>, laid invisibly over the button, so keyboards, screen readers and phones get
 * the platform's own picker; the button shows the status. Dates fill in as on the shelf
 * (Reading starts today, Read finishes today); progress, notes and rating live on
 * Account → Bookshelf. Buying doesn't put a book here: that's the reader's call.
 * Signed out: nothing.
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
