"use client";

import { type CSSProperties, Suspense, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { Pick } from "@/components/shop/home/home-data";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { cn } from "@/lib/utils";

import { CreditBlock } from "./edition/CreditBlock";
import { DiscoveryPanel, DiscoverySkeleton } from "./edition/DiscoveryPanel";
import { EditionMasthead } from "./edition/EditionMasthead";
import { EditionMotion } from "./edition/EditionMotion";
import { EditionNav } from "./edition/EditionNav";
import { LibraryPanel } from "./edition/LibraryPanel";
import { ReadersJournal } from "./edition/ReadersJournal";
import { useEditionData } from "./edition/use-edition-data";

type Stage = "new" | "returning";

/**
 * The two compositions, as grid areas, so the four sections keep their place in the
 * tree (nothing remounts) and only move. Columns at 1024px+: 3fr · 5fr · 4.5fr, so the
 * wide slot of the first row is ~64% and the narrow one ~36%.
 *
 * Returning: the reader's own shelf leads (wide), discovery beside it; then the small
 * credit block and the wide journal.
 * New: discovery leads in the wide slot and the empty library, an invitation, sits
 * beside it; the first steps run wide beneath, credit at their side.
 *
 * Tablet recomposes rather than shrinks: the lead runs full width, the second piece and
 * the journal share the next row with credit tucked under the second piece. Phones read
 * the sections in the order of the composition.
 */
const GRID: Record<Stage, string> = {
  returning: cn(
    "[grid-template-areas:'lib'_'dis'_'cre'_'jou']",
    "md:grid-cols-2 md:[grid-template-areas:'lib_lib'_'dis_jou'_'cre_jou']",
    "lg:grid-cols-[minmax(0,3fr)_minmax(0,5fr)_minmax(0,4.5fr)] lg:[grid-template-areas:'lib_lib_dis'_'cre_jou_jou']",
  ),
  new: cn(
    "[grid-template-areas:'dis'_'lib'_'jou'_'cre']",
    "md:grid-cols-2 md:[grid-template-areas:'dis_dis'_'lib_jou'_'cre_jou']",
    "lg:grid-cols-[minmax(0,3fr)_minmax(0,5fr)_minmax(0,4.5fr)] lg:[grid-template-areas:'dis_dis_lib'_'jou_jou_cre']",
  ),
};

/** Each section: its grid area, its view-transition name, its place in the entrance. */
const slot = (area: string, d: number) =>
  ({ gridArea: area, viewTransitionName: `ed-${AREA_NAME[area]}`, "--d": d }) as CSSProperties;
/**
 * The running numbers follow the reading order of each composition: left to right, then
 * down (a new reader meets discovery first, a returning one their own shelf).
 */
const NUMBER: Record<Stage, Record<"lib" | "dis" | "cre" | "jou", number>> = {
  new: { dis: 1, lib: 2, jou: 3, cre: 4 },
  returning: { lib: 1, dis: 2, cre: 3, jou: 4 },
};
const AREA_NAME: Record<string, string> = {
  lib: "library",
  dis: "discovery",
  cre: "credit",
  jou: "journal",
};

/**
 * Follows the reader's stage. The first answer is taken as it is; a later change (the
 * first book saved, the last one removed) recomposes the edition through a view
 * transition, so the sections glide to their new places instead of jumping. Without
 * view transitions, or with reduced motion, it simply changes.
 */
function useComposition(target: Stage | null): Stage {
  const [shown, setShown] = useState<Stage>(target ?? "returning");
  const settled = useRef(target !== null);
  useEffect(() => {
    if (target === null || target === shown) {
      if (target !== null) settled.current = true;
      return;
    }
    const first = !settled.current;
    settled.current = true;
    const calm =
      first ||
      typeof document.startViewTransition !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) setShown(target);
    else document.startViewTransition(() => flushSync(() => setShown(target)));
  }, [target, shown]);
  return shown;
}

/**
 * ★ Account → Overview, "The Reader's Edition" (where sign-in lands): a personal issue
 * of the shop's magazine rather than a dashboard. The masthead greets the reader by
 * name; an index row replaces the sidebar; then four sections on an asymmetric grid,
 * each in its own colour: the reader's library (midnight), something to discover
 * (periwinkle), their credit (lime), their story so far (paper), numbered in the order
 * the composition reads.
 *
 * Every word and number is the account's real data from the queries its own pages use;
 * the composition follows it (new readers: discovery first; returning readers: their
 * shelf first). See docs/DESIGN.md "Account".
 */
export function AccountOverview({ curated }: { curated: Promise<Pick[]> }) {
  const data = useEditionData();
  const stage = useComposition(data.settled ? data.stage : null);
  const n = NUMBER[stage];

  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <EditionMotion />
      <EditionMasthead />
      <EditionNav />

      <div className={cn("mt-5 grid gap-4 lg:mt-6 lg:gap-5", GRID[stage])}>
        <div data-ed-section="" style={slot("lib", stage === "new" ? 1 : 0)} className="grid">
          <LibraryPanel stage={stage} n={n.lib} />
        </div>
        <div data-ed-section="" style={slot("dis", stage === "new" ? 0 : 1)} className="grid">
          <SectionErrorBoundary>
            <Suspense fallback={<DiscoverySkeleton n={n.dis} />}>
              <DiscoveryPanel curated={curated} n={n.dis} />
            </Suspense>
          </SectionErrorBoundary>
        </div>
        <div data-ed-section="" style={slot("cre", stage === "new" ? 3 : 2)} className="grid">
          <CreditBlock n={n.cre} />
        </div>
        <div data-ed-section="" style={slot("jou", stage === "new" ? 2 : 3)} className="grid">
          <ReadersJournal data={data} n={n.jou} />
        </div>
      </div>
    </div>
  );
}
