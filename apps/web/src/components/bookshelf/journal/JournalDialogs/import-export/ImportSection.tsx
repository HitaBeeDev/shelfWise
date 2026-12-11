"use client";

import type { ShelfImportResult } from "@shelfwise/shared";
import { useId, useRef, useState } from "react";

import { DialogSection } from "@/components/account/wishlist/WishlistDialog/DialogSection";
import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useT } from "@/i18n/client/use-t";
import { readShelfCsv } from "@/lib/bookshelf/read-shelf-csv";
import { cn } from "@/lib/utils";

import { useBookshelf } from "../../../use-bookshelf/use-bookshelf";
import type { ReadyFile } from "./import-export.types";
import { ImportReady } from "./ImportReady";
import { ImportResult } from "./ImportResult";
import { NothingToImport } from "./NothingToImport";

/** The file is parsed here and only the rows are sent, in batches. */
export function ImportSection() {
  const t = useT();
  const shelf = useBookshelf();
  const fileRef = useRef<HTMLInputElement>(null);
  const fileId = useId();
  const [ready, setReady] = useState<ReadyFile | null>(null);
  const [done, setDone] = useState(0);
  const [result, setResult] = useState<ShelfImportResult | null>(null);

  const pick = async (file: File | undefined) => {
    setResult(null);
    if (!file) return setReady(null);
    setReady({ name: file.name, ...readShelfCsv(await file.text()) });
  };
  const start = () => {
    if (!ready) return;
    setDone(0);
    shelf.importRows.mutate(
      { rows: ready.rows, onProgress: setDone },
      {
        onSuccess: (r) => {
          setResult(r);
          setReady(null);
          if (fileRef.current) fileRef.current.value = "";
        },
      },
    );
  };

  return (
    <DialogSection label={t("journal.ioImport")}>
      <p className="text-sm text-ink-muted">{t("csv.import")}</p>
      <label
        htmlFor={fileId}
        className={cn(
          squareButton("outline"),
          "h-9 cursor-pointer justify-self-start px-3 text-xs has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
        )}
      >
        {t("journal.ioChoose")}
        <input
          ref={fileRef}
          id={fileId}
          type="file"
          accept=".csv,text/csv"
          // Cleared on each click, so picking the same file again (after fixing it, or
          // to import it once more) still counts as a new choice: the browser fires no
          // change event for a file that is already selected.
          onClick={(e) => {
            e.currentTarget.value = "";
          }}
          onChange={(e) => void pick(e.target.files?.[0])}
          className="sr-only"
        />
      </label>
      {ready && ready.rows.length === 0 && <NothingToImport file={ready} />}
      {ready && ready.rows.length > 0 && (
        <ImportReady
          file={ready}
          importing={shelf.importRows.isPending}
          done={done}
          onStart={start}
        />
      )}
      {result && <ImportResult result={result} />}
    </DialogSection>
  );
}
