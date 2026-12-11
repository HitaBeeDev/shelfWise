"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function SearchBooksLink({ q }: { q: string }) {
  const t = useT();
  return (
    <Link
      href={routes.search(q)}
      className="group/s inline-flex items-center gap-1.5 justify-self-start py-2 text-sm font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {t("circle.searchBooks", { q })}
      <span
        aria-hidden
        className="transition-[translate] duration-(--motion-fast) group-hover/s:translate-x-1"
      >
        →
      </span>
    </Link>
  );
}
