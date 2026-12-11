"use client";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { ReadyFile } from "./import-export.types";

interface ImportReadyProps {
  file: ReadyFile;
  importing: boolean;
  done: number;
  onStart: () => void;
}

export function ImportReady({ file, importing, done, onStart }: ImportReadyProps) {
  const t = useT();
  const localize = useLocalizeMessage();
  const { rows, problems } = file;
  return (
    <div className="grid gap-2 text-sm" role="status">
      <p className="text-ink">
        {t(rows.length === 1 ? "csv.ready.one" : "csv.ready.other", {
          name: file.name,
          count: rows.length,
        })}
        {problems.length > 0 &&
          t(problems.length === 1 ? "csv.leftOut.one" : "csv.leftOut.other", {
            count: problems.length,
          })}
        .
      </p>
      {problems.length > 0 && (
        <ul className="max-h-28 overflow-y-auto border-l border-line pl-3 text-xs text-ink-muted">
          {problems.slice(0, 20).map((p) => (
            <li key={p.line}>{t("csv.line", { line: p.line, message: localize(p.message) })}</li>
          ))}
          {problems.length > 20 && <li>{t("csv.more", { count: problems.length - 20 })}</li>}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={importing}
          onClick={onStart}
          className={cn(squareButton("ink"), "h-9 px-4 text-xs")}
        >
          {importing
            ? t("csv.importing", { done, total: rows.length })
            : t("csv.go", { count: rows.length })}
        </button>
        <p className="text-xs text-ink-muted">{t("csv.keep")}</p>
      </div>
    </div>
  );
}
