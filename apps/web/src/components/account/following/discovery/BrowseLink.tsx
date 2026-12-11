"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function BrowseLink() {
  const t = useT();
  return (
    <Link
      href={routes.books()}
      className="group/b inline-flex items-center gap-1.5 justify-self-end py-1 text-xs font-semibold tracking-[0.06em] text-ink uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {t("circle.browse")}
      <span
        aria-hidden
        className="transition-[translate] duration-(--motion-fast) group-hover/b:translate-x-1"
      >
        →
      </span>
    </Link>
  );
}
