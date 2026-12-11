"use client";

import { use } from "react";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import type { WriterCard } from "../data/writer.types";
import { BrowseLink } from "./BrowseLink";
import { WriterRow } from "./WriterRow";
import { WriterRows } from "./WriterRows";

export function StarterWriters({
  starters,
  columns,
}: {
  starters: Promise<WriterCard[] | null>;
  columns: 1 | 2;
}) {
  const t = useT();
  const writers = use(starters);
  if (!writers || writers.length === 0) {
    return (
      <p className="py-3 text-sm text-ink-muted">
        {t("circle.startersFailed")}{" "}
        <Link href={routes.books()} className="font-medium text-ink underline underline-offset-4">
          {t("circle.browse")}
        </Link>
      </p>
    );
  }
  return (
    <div className="grid gap-2">
      <p className="text-xs text-ink-muted">{t("circle.starters")}</p>
      <WriterRows columns={columns}>
        {writers.map((w, i) => (
          <WriterRow key={w.slug} slug={w.slug} name={w.name} initial={w} index={i} />
        ))}
      </WriterRows>
      <BrowseLink />
    </div>
  );
}
