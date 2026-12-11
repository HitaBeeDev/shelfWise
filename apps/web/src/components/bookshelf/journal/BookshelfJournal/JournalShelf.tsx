"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import type { countByStatus } from "@/lib/bookshelf/count-by-status";
import { filterShelf } from "@/lib/bookshelf/filter-shelf";

import { JOURNAL_PANEL } from "../StatusNav/status-nav.constants";
import { StatusNav } from "../StatusNav/StatusNav";
import { viewTabId } from "../StatusNav/view-tab-id";
import { History } from "./History";
import { QuietAction } from "./QuietAction";
import { Shelf } from "./Shelf";
import { ShelfSearch } from "./ShelfSearch";
import { TagFilter } from "./TagFilter";
import type { useJournalView } from "./use-journal-view";

interface JournalShelfProps {
  entries: ShelfEntry[];
  tags: string[];
  counts: ReturnType<typeof countByStatus>;
  journal: ReturnType<typeof useJournalView>;
  filter: { tag: string | null; text: string };
  onFilter: (filter: { tag: string | null; text: string }) => void;
  onAdd: () => void;
  onImport: () => void;
}

export function JournalShelf(props: JournalShelfProps) {
  const { entries, tags, counts, filter, onFilter, onAdd, onImport } = props;
  const t = useT();
  const { tag, text } = filter;
  const { view, shownView, leaving, select } = props.journal;

  return (
    <div key="shelf" data-wl-in="" className="grid gap-4">
      <StatusNav view={view} counts={counts} onSelect={select} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {shownView === "HISTORY" ? (
          <span />
        ) : (
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <ShelfSearch value={text} onChange={(next) => onFilter({ tag, text: next })} />
            <TagFilter tags={tags} tag={tag} onChange={(next) => onFilter({ tag: next, text })} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <QuietAction onClick={onAdd} icon="plus">
            {t("shelfView.addElsewhere")}
          </QuietAction>
          <QuietAction onClick={onImport} icon="arrow">
            {t("shelfView.importExport")}
          </QuietAction>
        </div>
      </div>
      <div
        id={JOURNAL_PANEL}
        role="tabpanel"
        aria-labelledby={viewTabId(view)}
        aria-busy={leaving ? true : undefined}
      >
        <div
          key={shownView}
          data-wl-in={leaving ? undefined : ""}
          data-wl-out={leaving ? "" : undefined}
        >
          {shownView === "HISTORY" ? (
            <History entries={entries} />
          ) : (
            <Shelf
              view={shownView}
              entries={filterShelf(entries, { status: shownView, tag, query: text })}
              filtered={tag !== null || text.trim() !== ""}
              onTag={(name) => {
                onFilter({ tag: name, text });
                select("ALL");
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
