import type { ReactNode } from "react";

import type { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import type { JournalEvent } from "../data/journal-event.types";
import { EventTitle } from "./EventTitle";

export function describeEvent(
  event: JournalEvent,
  t: ReturnType<typeof useT>,
): { href: string; main: ReactNode; extra?: string } {
  switch (event.kind) {
    case "saved":
      return {
        href: routes.book(event.book.slug),
        main: <EventTitle>{event.book.title}</EventTitle>,
        extra: event.book.authorNames,
      };
    case "shelved":
      return {
        href: event.slug ? routes.book(event.slug) : routes.accountBookshelf(),
        main: <EventTitle>{event.title}</EventTitle>,
      };
    case "followed":
      return { href: routes.author(event.slug), main: <EventTitle>{event.name}</EventTitle> };
    case "ordered":
      return {
        href: routes.accountOrder(event.order.number),
        main: <span className="font-mono text-sm">{event.order.number}</span>,
        extra: [
          t(event.order.itemCount === 1 ? "orderList.books.one" : "orderList.books.other", {
            count: event.order.itemCount,
          }),
          t(`orderStatus.${event.order.status}`),
        ].join(" · "),
      };
    case "giftCard":
      return {
        href: routes.accountGiftCards(),
        main: (
          <span className="text-sm">{t("edition.journal.cardEnding", { last4: event.last4 })}</span>
        ),
      };
  }
}
