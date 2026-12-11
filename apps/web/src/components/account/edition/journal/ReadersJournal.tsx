"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { SectionLabel } from "../SectionLabel";
import { FirstSteps } from "./FirstSteps";
import type { EditionData } from "./journal.types";
import { JournalEntries } from "./JournalEntries";
import { JournalError } from "./JournalError";
import { JournalHeading } from "./JournalHeading";
import { JournalSkeleton } from "./JournalSkeleton";
import { journalState } from "./journalState";

/**
 * Only real activity: nothing is inferred, no reading streaks, no "books finished".
 */
export function ReadersJournal({ data, n }: { data: EditionData; n: number }) {
  const t = useT();
  const { sources, pending, failed, latest, events, empty } = journalState(data);

  return (
    <section
      aria-labelledby="ed-journal-title"
      className="@container grid content-start gap-5 border-t-2 border-ink pt-5"
    >
      <SectionLabel n={n}>{t("edition.journal.label")}</SectionLabel>

      <div
        className={cn(
          "grid gap-x-10 gap-y-4",
          !empty && "gap-y-6 @3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]",
        )}
      >
        <JournalHeading empty={empty} />

        {pending ? (
          <JournalSkeleton />
        ) : failed === sources.length ? (
          <JournalError onRetry={() => sources.forEach((q) => void q.refetch())} />
        ) : empty ? (
          <FirstSteps />
        ) : (
          <JournalEntries latest={latest} events={events} partial={failed > 0} />
        )}
      </div>
    </section>
  );
}
