import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { Bestsellers } from "@/components/shop/home/Bestsellers";
import { BookGallery } from "@/components/shop/home/BookGallery";
import { CollectionSpreads } from "@/components/shop/home/CollectionSpreads";
import { FeatureSpread } from "@/components/shop/home/FeatureSpread";
import { loadGallery, loadMoods } from "@/components/shop/home/home-data";
import { HomeMotion } from "@/components/shop/home/HomeMotion";
import { HomeStatement } from "@/components/shop/home/HomeStatement";
import { MoodRoom } from "@/components/shop/home/MoodRoom";
import { ShoppingInfo } from "@/components/shop/home/ShoppingInfo";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { isLocale, type Locale } from "@/i18n/config";
import { getLang, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]">["params"];

async function langOf(params: Params): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : "en";
}

async function StructuredData({ params }: { params: Params }) {
  return <HomeJsonLd lang={await langOf(params)} />;
}

async function Statement({ params }: { params: Params }) {
  return <HomeStatement lang={await langOf(params)} />;
}

async function Gallery() {
  const picks = await loadGallery();
  return picks.length > 0 ? <BookGallery picks={picks} /> : null;
}

async function Moods({ params }: { params: Params }) {
  const moods = await loadMoods(await langOf(params));
  return moods.length > 0 ? <MoodRoom moods={moods} /> : null;
}

/** The page's one column system: 1440px, 24 / 48 / 64px margins, shared with the header. */
function Container({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`mx-auto w-full max-w-shell px-6 md:px-12 xl:px-16 ${className ?? ""}`}>
      {children}
    </div>
  );
}

/** A streamed section with its own skeleton and error card. */
function Streamed({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return (
    <SectionErrorBoundary title={<T k="error.loadShelf" />}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SectionErrorBoundary>
  );
}

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: localeAlternates(routes.home(), await getLang(params)) };
}

/**
 * ★ The home page as an interactive cultural magazine (docs/DESIGN.md "Home page"):
 * the statement with search and the book gallery in the first screen, then bestsellers,
 * the cobalt feature, the mood room, the collection spreads, the reader's own shelves and
 * the shop's facts. Sections alternate paper, white, cobalt, a mood's colour, black and
 * lime. Every section streams in on its own; the statement is in the first HTML.
 */
export default function HomePage({ params }: PageProps<"/[lang]">) {
  return (
    <>
      <HomeMotion />
      <Suspense fallback={null}>
        <StructuredData params={params} />
      </Suspense>

      <Container className="grid gap-8 pt-6 pb-16 lg:gap-10 lg:pt-8 lg:pb-24">
        <Suspense fallback={<div className="h-[17rem]" />}>
          <Statement params={params} />
        </Suspense>
        <Streamed fallback={<Skeleton className="h-[27rem] w-full rounded-none xl:h-[29rem]" />}>
          <Gallery />
        </Streamed>
      </Container>

      <div className="bg-surface">
        <Container className="py-20 lg:py-28">
          <Streamed fallback={<Skeleton className="h-[40rem] w-full rounded-none" />}>
            <Bestsellers />
          </Streamed>
        </Container>
      </div>

      <Streamed fallback={<Skeleton className="h-[40rem] w-full rounded-none" />}>
        <FeatureSpread />
      </Streamed>

      <Streamed fallback={<Skeleton className="h-[44rem] w-full rounded-none" />}>
        <Moods params={params} />
      </Streamed>

      <Streamed fallback={<Skeleton className="h-[60rem] w-full rounded-none" />}>
        <CollectionSpreads />
      </Streamed>

      <Container className="grid gap-20 py-20 lg:py-28">
        {/* Per reader, in the browser: nothing for a first-time guest. */}
        <PersonalShelves />
        <ShoppingInfo />
      </Container>
    </>
  );
}
