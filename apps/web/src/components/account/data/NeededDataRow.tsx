"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { NeededData } from "./neededData";
import { TEXT_ACTION } from "./textAction";

export function NeededDataRow({ row }: { row: NeededData }) {
  const t = useT();
  return (
    <div className="grid gap-x-8 gap-y-1 border-b border-line py-4 sm:grid-cols-[14rem_minmax(0,1fr)_auto]">
      <dt className="font-medium">{t(row.title)}</dt>
      <dd className="grid max-w-prose gap-0.5 text-sm">
        <p>{t(row.stored)}</p>
        <p className="text-ink-muted">{t(row.why)}</p>
      </dd>
      <dd className="flex flex-wrap gap-x-4 gap-y-1 pt-1 sm:justify-end sm:pt-0">
        {row.links.map((link) => (
          <Link key={link.href} href={link.href} className={cn(TEXT_ACTION, "whitespace-nowrap")}>
            {t(link.label)}
          </Link>
        ))}
      </dd>
    </div>
  );
}
