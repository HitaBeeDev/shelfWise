import type { TocEntry } from "@shelfwise/shared";

import { T } from "@/i18n/client";
import { cn } from "@/lib/utils";

const INDENT = ["", "pl-5", "pl-10"] as const;

/**
 * ★ The edition's table of contents (CHECKLIST 25.1), where Open Library has one. Folded
 * by default: some run to 78 lines. A native <details>, so it opens with the keyboard
 * and works without JavaScript. Nothing at all when there are no contents.
 */
export function TableOfContents({ entries, lang }: { entries: TocEntry[]; lang?: string }) {
  if (entries.length === 0) return null;
  return (
    <details className="group rounded-md border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-serif text-2xl [&::-webkit-details-marker]:hidden">
        <span>
          <T k="toc.title" />
        </span>
        <span className="flex items-center gap-2 font-sans text-sm text-ink-muted">
          <T
            k={entries.length === 1 ? "toc.entries.one" : "toc.entries.other"}
            vars={{ count: entries.length }}
          />
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          >
            <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </span>
      </summary>
      <ol lang={lang} className="grid gap-1.5 border-t border-line px-4 py-3 text-sm">
        {entries.map((entry, i) => (
          <li
            key={i}
            className={cn(
              "flex items-baseline justify-between gap-4",
              INDENT[entry.level],
              entry.level === 0 && entries.some((e) => e.level > 0) && "font-medium",
            )}
          >
            <span className="min-w-0">
              {entry.label && <span className="mr-2 text-ink-muted">{entry.label}</span>}
              {entry.title}
            </span>
            {entry.page && (
              <span className="shrink-0 text-ink-muted tabular-nums">
                {/* Read as "Kapitel 1, page 9", not "Kapitel 19". */}
                <span className="sr-only">
                  <T k="toc.page" />
                </span>
                {entry.page}
              </span>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}
