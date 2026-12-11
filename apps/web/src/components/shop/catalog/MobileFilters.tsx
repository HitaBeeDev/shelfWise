"use client";

import type { CatalogFacets } from "@shelfwise/shared";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/components/ui/button-classes";
import { Drawer } from "@/components/ui/Drawer";
import { Link } from "@/i18n/client/Link";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";

import { FilterPanel } from "./FilterPanel/FilterPanel";

export function MobileFilters({
  activeCount,
  total,
  facets,
}: {
  activeCount: number;
  total: number;
  facets: CatalogFacets;
}) {
  const [open, setOpen] = useState(false);
  const pathname = useShopPathname();
  const t = useT();

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-9 rounded-none border-2 border-ink bg-transparent text-xs font-bold tracking-[0.02em] uppercase hover:bg-ink/5 lg:hidden"
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path
            d="M2 4h12M4 8h8M6 12h4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        {t("catalog.filters")}
        {activeCount > 0 ? ` (${activeCount})` : ""}
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={t("catalog.filters")}
        side="left"
        footer={
          <div className="flex items-center gap-2">
            <Link
              href={pathname}
              className={buttonClasses({ variant: "ghost", className: "flex-1" })}
            >
              {t("catalog.clearAll")}
            </Link>
            <Button className="flex-1" onClick={() => setOpen(false)}>
              {t(total === 1 ? "catalog.showBooks.one" : "catalog.showBooks.other", {
                count: total,
              })}
            </Button>
          </div>
        }
      >
        <FilterPanel facets={facets} />
      </Drawer>
    </>
  );
}
