"use client";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import type { ReadyFile } from "./import-export.types";

/** Says why plainly instead of offering "Import 0". */
export function NothingToImport({ file }: { file: ReadyFile }) {
  const t = useT();
  const localize = useLocalizeMessage();
  const first = file.problems[0];
  return (
    <div role="alert" className="grid gap-1 border-l-2 border-danger pl-3 text-sm">
      <p className="font-medium text-ink">{t("csv.nothing", { name: file.name })}</p>
      {first && (
        <p className="text-ink-muted">
          {file.problems.length === 1 && first.line === 1
            ? localize(first.message)
            : t("csv.line", { line: first.line, message: localize(first.message) })}
        </p>
      )}
    </div>
  );
}
