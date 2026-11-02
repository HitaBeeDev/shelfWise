import Link from "next/link";

import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** The four demo queries: they show what smart search understands. */
export const EXAMPLE_PROMPTS = [
  { q: "a cozy mystery set in winter under €15", lang: "en" },
  { q: "a short book for a train ride", lang: "en" },
  { q: "something like The Hobbit but for adults", lang: "en" },
  { q: "ein spannender Krimi unter 12 Euro", lang: "de" },
] as const;

export function ExamplePrompts({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
      <span className="text-sm text-ink-muted">Try:</span>
      {EXAMPLE_PROMPTS.map(({ q, lang }) => (
        <Link
          key={q}
          href={routes.search(q)}
          lang={lang}
          className={cn(
            "rounded-full border border-line-strong bg-surface/70 px-3 py-1.5 text-sm text-ink",
            "transition-colors hover:border-accent hover:text-accent",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          “{q}”
        </Link>
      ))}
    </div>
  );
}
