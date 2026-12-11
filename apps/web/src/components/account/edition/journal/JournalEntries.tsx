"use client";

import type { OrderSummary } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import type { JournalEvent } from "../data/journal-event.types";
import { EventRow } from "./EventRow";
import { LatestOrder } from "./LatestOrder";
import { QuietLink } from "./QuietLink";

export function JournalEntries({
  latest,
  events,
  partial,
}: {
  latest: OrderSummary | undefined;
  events: JournalEvent[];
  partial: boolean;
}) {
  const t = useT();
  return (
    <div className="grid content-start gap-4">
      {latest && <LatestOrder order={latest} />}
      <ol className="grid">
        {events.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        {partial ? <p className="text-ink-muted">{t("edition.journal.partial")}</p> : <span />}
        <QuietLink href={routes.accountOrders()}>{t("edition.journal.allOrders")}</QuietLink>
      </div>
    </div>
  );
}
