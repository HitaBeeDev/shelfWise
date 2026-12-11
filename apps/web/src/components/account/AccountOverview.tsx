"use client";

import { type CSSProperties, Suspense, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { Pick } from "@/components/shop/home/home-data";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { cn } from "@/lib/utils";

import { CreditBlock } from "./edition/CreditBlock";
import { DiscoveryPanel } from "./edition/discovery/DiscoveryPanel";
import { DiscoverySkeleton } from "./edition/discovery/DiscoverySkeleton";
import { ReadersJournal } from "./edition/journal/ReadersJournal";
import { LibraryPanel } from "./edition/library/LibraryPanel";
import { EditionMasthead } from "./edition/masthead/EditionMasthead";
import { EditionMotion } from "./edition/motion/EditionMotion";
import { EditionNav } from "./edition/nav/EditionNav";
import { useEditionData } from "./edition/use-edition-data";

type Stage = "new" | "returning";

/**
 * Grid areas, so the four sections keep their place in the tree (nothing remounts) and
 * only move between compositions.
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
 * A later stage change recomposes through a view transition, so the sections glide
 * instead of jumping.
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
 * Uses the same queries as the account's own pages. See docs/DESIGN.md "Account".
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
