"use client";

import { Link } from "@/i18n/client/Link";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function ExamplePrompts({ className }: { className?: string }) {
  const language = useLang();
  const t = useT();
  const prompts = EXAMPLE_PROMPTS.filter((p) => p.lang === language);

  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
      <span className="text-sm text-ink-muted">{t("home.try")}</span>
      <ul aria-label={t("examples.label")} className="contents">
        {prompts.map(({ q, lang }) => (
          <li key={q}>
            <Link
              href={routes.search(q)}
              lang={lang}
              className={cn(
                "block rounded-full border border-line-strong bg-surface/70 px-3 py-1 text-sm text-ink pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center pointer-coarse:px-4",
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
