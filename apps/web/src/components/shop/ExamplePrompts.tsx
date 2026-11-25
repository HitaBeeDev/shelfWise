"use client";

import Link from "next/link";

import { useBookLanguage } from "@/lib/book-language";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/**
 * The demo queries: they show what smart search understands. Three at a time, in the
 * header's book language (EN / DE). Each is in search-eval/queries.json word for word
 * (scripts/search-eval.test.ts reads this list), so the demos are measured, not hoped for.
 */
export const EXAMPLE_PROMPTS = [
  { q: "a cozy mystery set in winter under €15", lang: "en" },
  { q: "a short book for a train ride", lang: "en" },
  { q: "something like The Hobbit but for adults", lang: "en" },
  { q: "ein spannender Krimi unter 12 Euro", lang: "de" },
  { q: "Bücher wie Der Name der Rose", lang: "de" },
  { q: "griechische Mythen neu erzählt für Erwachsene", lang: "de" },
] as const;

export function ExamplePrompts({ className }: { className?: string }) {
  const language = useBookLanguage();
  const prompts = EXAMPLE_PROMPTS.filter((p) => p.lang === language);

  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
      <span className="text-sm text-ink-muted">Try:</span>
      <ul aria-label="Example searches" className="contents">
        {prompts.map(({ q, lang }) => (
          <li key={q}>
            <Link
              href={routes.search(q)}
              lang={lang}
              className={cn(
                "block rounded-full border border-line-strong bg-surface/70 px-3 py-1 text-sm text-ink",
                "transition-colors hover:border-accent hover:text-accent",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              {q}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
