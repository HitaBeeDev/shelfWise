"use client";

import Link from "next/link";

import { useBookLanguage } from "@/lib/book-language";
import { EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** The example searches as links, in the header's book language (EN / DE). */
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
                "transition-colors duration-(--motion-hover) hover:border-discovery hover:text-discovery",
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
