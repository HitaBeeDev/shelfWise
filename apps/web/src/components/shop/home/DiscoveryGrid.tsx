import type { Language } from "@shelfwise/shared";

import { loadMoods, loadPicks, loadReleases } from "./discovery-data";
import { FeaturedPick } from "./FeaturedPick";
import { MoodModule } from "./MoodModule";
import { NewReleases } from "./NewReleases";

/**
 * ★ The discovery grid under the introduction, on the same 12 columns: the booksellers'
 * pick (6), new releases (3) and reading by mood (3), as one composition of three
 * contrasting surfaces. Each module enters through its own mask, a beat after the last
 * (HomeMotion). A module with nothing real to show is left out and the others widen.
 */
export async function DiscoveryGrid({ language }: { language: Language }) {
  const [picks, releases, moods] = await Promise.all([
    loadPicks().catch(() => []),
    loadReleases().catch(() => []),
    loadMoods(language).catch(() => []),
  ]);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
      {picks.length > 0 && (
        <div data-module="a" className="md:col-span-2 lg:col-span-6 lg:min-h-[36rem]">
          <FeaturedPick picks={picks} />
        </div>
      )}
      {releases.length > 0 && (
        <div data-module="b" className="lg:col-span-3">
          <NewReleases releases={releases} />
        </div>
      )}
      {moods.length > 0 && (
        <div data-module="c" className="lg:col-span-3">
          <MoodModule moods={moods} />
        </div>
      )}
    </div>
  );
}

/** The grid's footprint while it loads, so nothing below jumps when it arrives. */
export function DiscoveryGridSkeleton() {
  return (
    <div aria-hidden className="grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
      <div className="h-[36rem] animate-pulse bg-surface-sunken md:col-span-2 lg:col-span-6" />
      <div className="h-[36rem] animate-pulse bg-surface-sunken lg:col-span-3" />
      <div className="h-[36rem] animate-pulse bg-surface-sunken lg:col-span-3" />
    </div>
  );
}
