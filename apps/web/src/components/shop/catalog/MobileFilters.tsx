"use client";

import type { CatalogFacets } from "@shelfwise/shared";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Button, buttonClasses } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";

import { FilterPanel } from "./FilterPanel";

/** Below `lg`, the filters live in a drawer; results update behind it as you choose. */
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
  const pathname = usePathname();

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)} className="lg:hidden">
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path
            d="M2 4h12M4 8h8M6 12h4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        Filters{activeCount > 0 ? ` (${activeCount})` : ""}
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        side="left"
        footer={
          <div className="flex items-center gap-2">
            <Link
              href={pathname}
              className={buttonClasses({ variant: "ghost", className: "flex-1" })}
            >
              Clear all
            </Link>
            <Button className="flex-1" onClick={() => setOpen(false)}>
              Show {total} {total === 1 ? "book" : "books"}
            </Button>
          </div>
        }
      >
        <FilterPanel facets={facets} />
      </Drawer>
    </>
  );
}
