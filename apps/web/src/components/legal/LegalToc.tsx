import type { ReactNode } from "react";

import { T } from "@/i18n/client";

/**
 * ★ "On this page" for the legal pages (CHECKLIST §4.12): every section as an anchor link,
 * so a reader jumps to the part they came for. The sections' own `scroll-mt` keeps their
 * headings clear of the sticky header.
 */
export function LegalToc({ items }: { items: { id: string; title: ReactNode }[] }) {
  return (
    <nav aria-labelledby="legal-toc" className="grid gap-2 border-l-2 border-line pl-4 text-sm">
      <h2 id="legal-toc" className="font-medium text-ink">
        <T k="legal.onThisPage" />
      </h2>
      <ol className="grid gap-1">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className="text-accent underline-offset-4 hover:underline">
              {item.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
