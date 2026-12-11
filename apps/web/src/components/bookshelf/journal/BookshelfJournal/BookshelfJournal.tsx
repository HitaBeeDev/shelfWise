"use client";

import { type CSSProperties, useState } from "react";

import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";
import { countByStatus } from "@/lib/bookshelf/count-by-status";

import { useBookshelf } from "../../use-bookshelf/use-bookshelf";
import { AddBookDialog } from "../JournalDialogs/AddBookDialog";
import { ImportExportDialog } from "../JournalDialogs/ImportExportDialog";
import { ReadingChallenge } from "../ReadingChallenge/ReadingChallenge";
import { FirstChapter } from "./FirstChapter";
import { JournalShelf } from "./JournalShelf";
import { JournalSkeleton } from "./JournalSkeleton";
import { LibraryActions } from "./LibraryActions";
import { useJournalView } from "./use-journal-view";

/**
 * Reads the shelf's one query, shared with the overview and the book pages, so a change
 * anywhere shows everywhere.
 */
export function BookshelfJournal() {
  const t = useT();
  const { query } = useBookshelf();
  const [dialog, setDialog] = useState<"add" | "io" | null>(null);
  // Counts openings, so each one starts fresh.
  const [ioRound, setIoRound] = useState(0);
  const counts = countByStatus(query.data?.entries ?? []);
  const journal = useJournalView(counts, (query.data?.entries.length ?? 0) > 0);
  const [filter, setFilter] = useState<{ tag: string | null; text: string }>({
    tag: null,
    text: "",
  });
  const openIo = () => {
    setIoRound((n) => n + 1);
    setDialog("io");
  };

  if (query.isPending) return <JournalSkeleton />;
  if (query.isError) {
    return (
      <div className="pt-6">
        <ErrorState title={t("shelfView.error")} onRetry={() => void query.refetch()} />
      </div>
    );
  }

  const { entries, tags, goals } = query.data;
  return (
    <div className="grid gap-5 pt-4 lg:gap-6 lg:pt-5">
      <div data-ed-section="" style={{ "--d": 0 } as CSSProperties}>
        <ReadingChallenge entries={entries} goals={goals} year={new Date().getFullYear()} />
      </div>
      {entries.length === 0 ? (
        <div
          key="empty"
          data-wl-in=""
          className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)] lg:gap-6"
        >
          <FirstChapter />
          <LibraryActions onAdd={() => setDialog("add")} onImport={openIo} />
        </div>
      ) : (
        <JournalShelf
          key="shelf"
          entries={entries}
          tags={tags}
          counts={counts}
          journal={journal}
          filter={filter}
          onFilter={setFilter}
          onAdd={() => setDialog("add")}
          onImport={openIo}
        />
      )}
      <AddBookDialog open={dialog === "add"} onClose={() => setDialog(null)} />
      <ImportExportDialog
        key={ioRound}
        open={dialog === "io"}
        onClose={() => setDialog(null)}
        entries={entries}
      />
    </div>
  );
}
