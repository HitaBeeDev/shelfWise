"use client";

import type { ShelfImportResult } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

export function ImportResult({ result }: { result: ShelfImportResult }) {
  const t = useT();
  return (
    <div role="status" className="grid gap-0.5 border-l-2 border-ink pl-3 text-sm">
      <p className="font-medium text-ink">
        {result.added === 0 && result.skipped === 0
          ? t("csv.nothingNew", { count: result.merged })
          : t("csv.result", { added: result.added, merged: result.merged })}
      </p>
      {(result.matched > 0 || result.skipped > 0) && (
        <p className="text-ink-muted">
          {[
            result.matched > 0 && t("csv.matched", { count: result.matched }),
            result.skipped > 0 && t("csv.skipped", { count: result.skipped }),
          ]
            .filter(Boolean)
            .map((part) => String(part).replace(/^,\s*/, ""))
            .join(", ")}
        </p>
      )}
    </div>
  );
}
