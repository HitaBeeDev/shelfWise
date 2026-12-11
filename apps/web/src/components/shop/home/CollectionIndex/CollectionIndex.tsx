"use client";

import { useT } from "@/i18n/client/use-t";

import { useStackedPager } from "../stacked-pager/use-stacked-pager";
import { COLLECTION_INDEX_CSS } from "./collection-index-css";
import type { IndexEntry } from "./CollectionIndex.types";
import { CollectionInfo } from "./CollectionInfo";
import { CollectionNumbers } from "./CollectionNumbers";
import { CollectionPager } from "./CollectionPager";
import { CollectionShelf } from "./CollectionShelf";

/** Just longer than the 160ms exit. */
const LEAVE_MS = 200;

/**
 * Every collection is rendered stacked in the same cells, so the height never moves; only
 * the current one is reachable, so each link always goes where it says. Nothing rotates by
 * itself.
 */
export function CollectionIndex({ collections }: { collections: IndexEntry[] }) {
  const t = useT();
  const total = collections.length;
  const pager = useStackedPager(total, LEAVE_MS);
  const { index, stateOf } = pager;
  const current = collections[index]!;

  return (
    <div data-col="" data-dir={pager.dir} className="bg-ink text-paper">
      <style href="collection-index" precedence="default">
        {COLLECTION_INDEX_CSS}
      </style>
      <div className="mx-auto grid w-full max-w-shell gap-x-5 gap-y-10 px-6 py-10 md:px-12 lg:grid-cols-12 lg:py-12 xl:px-16">
        <div className="grid content-between gap-8 lg:col-span-4">
          <div className="grid content-start gap-5">
            <CollectionNumbers collections={collections} stateOf={stateOf} />
            <div data-scroll="fade" data-scroll-delay={80} className="grid">
              {collections.map((c, i) => (
                <CollectionInfo key={c.slug} collection={c} state={stateOf(i)} />
              ))}
            </div>
          </div>
          {total > 1 && <CollectionPager collections={collections} pager={pager} />}
        </div>
        <div className="grid min-w-0 items-end lg:col-span-8">
          {collections.map((c, i) => (
            <CollectionShelf key={c.slug} collection={c} state={stateOf(i)} />
          ))}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {pager.turned
          ? t("home.collections.now", { n: index + 1, total, title: current.title })
          : ""}
      </p>
    </div>
  );
}
