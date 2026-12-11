"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

import type { ShelfBook } from "../data/shelf-book.types";
import { LibraryCounts } from "./LibraryCounts";
import { LibraryEmpty } from "./LibraryEmpty";
import { LibraryHeading } from "./LibraryHeading";
import { Shelf } from "./Shelf";

/**
 * Mounted once the data is in, so it knows which covers were there on arrival; only
 * covers added later get the entrance.
 */
export function LibraryBody({
  stage,
  books,
  saved,
  shelved,
}: {
  stage: "new" | "returning";
  books: ShelfBook[];
  saved: number | null;
  shelved: number | null;
}) {
  const [arrived] = useState(() => new Set(books.map((b) => b.key)));
  const empty = books.length === 0;

  return (
    <div
      className={cn(
        "grid gap-x-8 gap-y-5",
        empty ? "@xl:grid-cols-[minmax(0,1fr)_auto]" : "@3xl:grid-cols-[minmax(0,1fr)_auto]",
      )}
    >
      <div className="grid min-w-0 content-start gap-4">
        <LibraryHeading empty={empty} />
        {empty ? <LibraryEmpty stage={stage} /> : <Shelf books={books} arrived={arrived} />}
      </div>
      <LibraryCounts empty={empty} saved={saved} shelved={shelved} />
    </div>
  );
}
