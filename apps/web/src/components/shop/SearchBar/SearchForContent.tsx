"use client";

import { useT } from "@/i18n/client/use-t";

export function SearchForContent({ query }: { query: string }) {
  const t = useT();
  return (
    <span className="truncate">
      {t("search.searchFor", { q: "\u0000" })
        .split("\u0000")
        .flatMap((part, i) =>
          i === 0
            ? [part]
            : [
                <span key="q" className="font-medium">
                  {query}
                </span>,
                part,
              ],
        )}
    </span>
  );
}
