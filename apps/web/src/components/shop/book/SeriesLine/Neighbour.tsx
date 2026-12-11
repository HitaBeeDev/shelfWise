"use client";

import type { SeriesNeighbour } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

import { link } from "./SeriesLine.constants";

export function Neighbour({ label, book }: { label: MessageKey; book: SeriesNeighbour | null }) {
  const t = useT();
  if (!book) return null;
  return (
    <li className="grid gap-0.5">
      <span className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        {t(label)}
      </span>
      <Link href={routes.book(book.slug)} className={`text-sm text-ink ${link}`}>
        {book.position}. {book.title}
      </Link>
    </li>
  );
}
