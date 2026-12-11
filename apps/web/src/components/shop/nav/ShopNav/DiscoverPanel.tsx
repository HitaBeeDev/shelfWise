import { Suspense } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { Arrow } from "../../home/Arrow";
import { CollectionLinksSafe } from "./CollectionLinksSafe";
import { DiscoverWay } from "./DiscoverWay";
import { DISCOVER_LINKS, discoverColumn, discoverHeading } from "./ShopNav.constants";

/**
 * A small magazine index: the ways in, each with a line on where it goes, beside today's
 * staff collections with their lead covers; a dark foot to everything.
 */
export function DiscoverPanel() {
  return (
    <>
      <p className="mx-5 border-b border-ink pt-4 pb-2.5 text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
        <T k="nav.discover.kicker" />
      </p>
      <div className="grid lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)]">
        <div className={`${discoverColumn} grid content-start gap-3 px-5 pt-4 pb-4`}>
          <p className={discoverHeading}>
            <T k="nav.discover.explore" />
          </p>
          <ul className="grid">
            {DISCOVER_LINKS.map(({ href, label, note }, i) => (
              <DiscoverWay key={label} href={href} label={label} note={note} position={i} />
            ))}
          </ul>
        </div>
        <Suspense fallback={null}>
          <CollectionLinksSafe withCovers />
        </Suspense>
      </div>
      <div className="flex items-center justify-between gap-4 bg-[#171714] px-5 py-2.5">
        <p
          aria-hidden
          className="text-[0.6875rem] font-medium tracking-[0.14em] text-lime uppercase"
        >
          <T k="nav.discover.curious" />
        </p>
        <Link
          href={routes.books()}
          className="group/all inline-flex items-center gap-2 text-[0.8125rem] font-medium text-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        >
          <T k="home.edit.all" />
          <Arrow className="size-3.5 transition-[translate] duration-200 ease-page group-hover/all:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </div>
    </>
  );
}
