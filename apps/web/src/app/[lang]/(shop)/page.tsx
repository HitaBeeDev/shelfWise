import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { CollectionsBento } from "@/components/shop/home/CollectionsBento";
import { EditorsPick } from "@/components/shop/home/EditorsPick";
import { MoodDiscovery } from "@/components/shop/home/MoodDiscovery";
import { NewNoteworthy } from "@/components/shop/home/NewNoteworthy";
import { ReadersShelf } from "@/components/shop/home/ReadersShelf";
import { SearchHero } from "@/components/shop/home/SearchHero";
import { ShoppingInfo } from "@/components/shop/home/ShoppingInfo";
import { TrendingNow } from "@/components/shop/home/TrendingNow";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves";
import { Eyebrow } from "@/components/shop/Shelf";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { isLocale } from "@/i18n/config";
import { getLang, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

/**
 * One full-width band of the page. The tones alternate canvas and ivory, with the
 * booksellers' pick in forest green between them: the page's editorial rhythm.
 */
function Band({ ivory, children }: { ivory?: boolean; children: ReactNode }) {
  return (
    <div className={ivory ? "bg-surface" : undefined}>
      <div className="mx-auto grid w-full max-w-shell gap-24 px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        {children}
      </div>
    </div>
  );
}

/** A section that streams in on its own, with its own skeleton and error card. */
function Streamed({
  error,
  fallback,
  children,
}: {
  error: ReactNode;
  fallback: ReactNode;
  children: ReactNode;
}) {
  return (
    <SectionErrorBoundary title={error}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SectionErrorBoundary>
  );
}

/**
 * The site language is also the book language: German pages open with German books.
 * Read inside each streamed section, so the page shell never waits on the URL.
 */
async function languageOf(params: PageProps<"/[lang]">["params"]) {
  const { lang } = await params;
  return isLocale(lang) ? lang : "en";
}

/** The WebSite + shop JSON-LD, in the page's language (streams like the rest). */
async function StructuredData({ params }: { params: PageProps<"/[lang]">["params"] }) {
  return <HomeJsonLd lang={await languageOf(params)} />;
}

async function Moods({ params }: { params: PageProps<"/[lang]">["params"] }) {
  return <MoodDiscovery language={await languageOf(params)} />;
}

/** Title and description come from the layout; the page adds its language versions. */
export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: localeAlternates(routes.home(), await getLang(params)) };
}

/**
 * ★ The home page as an art-directed magazine (docs/DESIGN.md "Home page"): the hero with
 * search, moods, bestsellers, the booksellers' pick on forest green, the collections, the
 * readers' shelf, new arrivals, then the reader's own shelves and the shop's facts. The
 * hero's words and search box are static; every data section streams in on its own.
 */
export default function HomePage({ params }: PageProps<"/[lang]">) {
  return (
    <>
      <Suspense fallback={null}>
        <StructuredData params={params} />
      </Suspense>
      <SearchHero />

      <Band ivory>
        <section id="moods" aria-labelledby="shelf-moods" className="grid gap-10">
          <header className="grid gap-3">
            <Eyebrow>
              <T k="home.mood.eyebrow" />
            </Eyebrow>
            <h2 id="shelf-moods" className="font-serif text-headline text-balance">
              <T k="home.mood.title" />
            </h2>
          </header>
          <Streamed
            error={<T k="error.loadMoods" />}
            fallback={<Skeleton className="h-[28rem] w-full" />}
          >
            <Moods params={params} />
          </Streamed>
        </section>
      </Band>

      <Band>
        <Streamed
          error={<T k="error.loadBooks" />}
          fallback={<BookGridSkeleton count={6} className="lg:grid-cols-6 xl:grid-cols-6" />}
        >
          <TrendingNow />
        </Streamed>
      </Band>

      <Streamed
        error={<T k="error.loadShelf" />}
        fallback={<Skeleton className="h-[40rem] w-full rounded-none" />}
      >
        <EditorsPick />
      </Streamed>

      <Band>
        <Streamed
          error={<T k="error.loadShelf" />}
          fallback={<Skeleton className="h-[36rem] w-full" />}
        >
          <CollectionsBento />
        </Streamed>
      </Band>

      <Band ivory>
        <Streamed
          error={<T k="error.loadBooks" />}
          fallback={<Skeleton className="h-[26rem] w-full" />}
        >
          <ReadersShelf />
        </Streamed>
      </Band>

      <Band>
        <Streamed
          error={<T k="error.loadNew" />}
          fallback={<BookGridSkeleton count={6} className="lg:grid-cols-6 xl:grid-cols-6" />}
        >
          <NewNoteworthy />
        </Streamed>

        {/* Per reader, in the browser: nothing for a first-time guest. */}
        <PersonalShelves />

        <ShoppingInfo />
      </Band>
    </>
  );
}
