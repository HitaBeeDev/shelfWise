"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function ViewAuthor({
  slug,
  name,
  compact,
}: {
  slug: string;
  name: string;
  compact?: boolean;
}) {
  const t = useT();
  return (
    <Link
      href={routes.author(slug)}
      aria-label={compact ? t("circle.viewName", { name }) : undefined}
      className="group/view inline-flex h-9 items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-ink uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {!compact && t("circle.view")}
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/view:translate-x-1 group-focus-visible/view:translate-x-1 motion-reduce:translate-none"
      >
        <path
          d="M2 8h11M9 4l4 4-4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
      </svg>
    </Link>
  );
}
