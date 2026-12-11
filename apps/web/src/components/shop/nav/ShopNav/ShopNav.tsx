import { Suspense } from "react";

import { Landmark } from "@/i18n/client/Landmark";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { NavDisclosure } from "../NavDisclosure/NavDisclosure";
import { NavLink } from "../NavLink";
import { DiscoverPanel } from "./DiscoverPanel";
import { GenreLinks } from "./GenreLinks";
import { menuButton } from "./ShopNav.constants";

export function ShopNav({ className }: { className?: string }) {
  return (
    <Landmark labelKey="nav.main" className={className}>
      <ul className="flex items-center gap-0.5">
        <li>
          <NavLink href={routes.books()}>
            <T k="nav.books" />
          </NavLink>
        </li>
        <li>
          {/* The editorial directory (GenresMenu): on warm paper with a hairline frame and
              a soft shadow instead of the hard offset one. */}
          <NavDisclosure
            label={<T k="nav.genres" />}
            buttonClassName={menuButton}
            panelClassName="w-[min(57rem,calc(100vw-22rem))] max-h-[80vh] overflow-y-auto border border-ink/80 bg-paper p-0 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.35)]"
          >
            <Suspense
              fallback={
                <p className="px-5 py-4 text-sm text-ink-muted">
                  <T k="nav.genres.loading" />
                </p>
              }
            >
              <GenreLinks />
            </Suspense>
          </NavDisclosure>
        </li>
        <li>
          {/* Warm paper, a 1px ink frame and a soft shadow, as the Genres menu. */}
          <NavDisclosure
            label={<T k="nav.discover" />}
            buttonClassName={menuButton}
            drop="short"
            keepInView
            panelClassName="w-[min(22rem,calc(100vw-2rem))] lg:w-[min(42rem,calc(100vw-2rem))] max-h-[80vh] overflow-y-auto border border-ink bg-paper p-0 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.35)]"
          >
            <DiscoverPanel />
          </NavDisclosure>
        </li>
      </ul>
    </Landmark>
  );
}
