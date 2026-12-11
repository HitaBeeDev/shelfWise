import { T } from "@/i18n/client/T";

import { CollectionIndex } from "../CollectionIndex/CollectionIndex";
import { loadCollections } from "../home-data/load-collections";
import { entry } from "./entry";

export async function CollectionSpreads() {
  const collections = (await loadCollections()).map(entry).filter((c) => c.books.length > 0);
  if (collections.length === 0) return null;
  return (
    <section aria-labelledby="collections-title">
      <div className="mx-auto grid w-full max-w-shell gap-5 px-6 pt-10 pb-8 md:px-12 lg:pt-12 xl:px-16">
        <div className="flex items-center gap-4 text-sm">
          <p data-scroll="fade" className="flex shrink-0 items-baseline gap-3">
            <span className="font-editorial text-base italic">Nº 05</span>
            <span aria-hidden>—</span>
            <span className="font-black tracking-[-0.01em] uppercase">
              <T k="home.collections.kicker" />
            </span>
          </p>
          <span aria-hidden data-scroll="rule" className="h-0.5 flex-1 bg-ink" />
        </div>
        <header className="grid gap-4 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:items-end lg:gap-x-[clamp(2rem,5vw,5rem)]">
          <h2
            id="collections-title"
            className="text-[clamp(2.25rem,0.9rem+3.1vw,4.25rem)] leading-[0.88] tracking-[-0.04em]"
          >
            <span data-scroll="mask" className="block overflow-hidden">
              <span className="block font-black uppercase">
                <T k="home.collections.line1" />
              </span>
            </span>
            <span
              data-scroll="mask"
              data-scroll-delay={70}
              className="block overflow-hidden pr-[0.08em] pb-[0.14em]"
            >
              <em className="block font-editorial text-[1.06em] font-normal tracking-[0.005em] italic">
                <T k="home.collections.line2" />
                <span className="text-vermilion">.</span>
              </em>
            </span>
          </h2>
          <p
            data-scroll="fade"
            data-scroll-delay={120}
            className="max-w-[30rem] text-lg leading-snug text-pretty lg:pb-3"
          >
            <T k="home.collections.note" />
          </p>
        </header>
      </div>
      <CollectionIndex collections={collections} />
    </section>
  );
}
