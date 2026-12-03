import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { Arrow } from "@/components/shop/home/Arrow";
import { Bestsellers } from "@/components/shop/home/Bestsellers";
import { BookGallery } from "@/components/shop/home/BookGallery";
import { CollectionSpreads } from "@/components/shop/home/CollectionSpreads";
import { FeatureSpread } from "@/components/shop/home/FeatureSpread";
import { assignTones } from "@/components/shop/home/gallery-tones";
import { loadGallery, loadMoods } from "@/components/shop/home/home-data";
import { HomeMotion } from "@/components/shop/home/HomeMotion";
import { HomeStatement } from "@/components/shop/home/HomeStatement";
import { MoodRoom } from "@/components/shop/home/MoodRoom";
import { ArrowLink } from "@/components/shop/home/SectionHead";
import { ShoppingInfo } from "@/components/shop/home/ShoppingInfo";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { isLocale, type Locale } from "@/i18n/config";
import { getLang, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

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
  const tones = assignTones(picks.map((p) => p.book.genre.slug));
  return picks.length > 0 ? (
    <BookGallery picks={picks.map((p, i) => ({ ...p, tone: tones[i]! }))} />
  ) : null;
}

/** The gallery's compact heading: label and edition on a rule, the way out on the right. */
function GalleryHeading() {
  return (
    <div data-enter="heading" className="flex shrink-0 items-center gap-4 text-sm">
      <h2 id="edit-title" className="font-black tracking-[-0.01em] uppercase">
        <T k="home.edit.title" />
      </h2>
      <span aria-hidden className="font-editorial text-base italic">
        Nº 01
      </span>
      <span aria-hidden data-rule className="h-0.5 flex-1 bg-ink" />
      <ArrowLink href={routes.books()} size="sm">
        <T k="home.edit.all" />
      </ArrowLink>
    </div>
  );
}

async function BestsellerIndex({ params }: { params: Params }) {
  return <Bestsellers lang={await langOf(params)} />;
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

      {/* ★ The first screen, as one composition. From 1024px wide it is exactly the
          viewport under the demo strip (28px) and header (72px + 2px rule): 100dvh less
          6.375rem, never shorter than 36rem (shorter screens scroll rather than squeeze)
          nor taller than 48rem (past that, the covers, sized by the panels' width, could only gain empty colour around them; the extra height is left as room below). The statement and the gallery's heading take what they
          need; the gallery takes the rest (flex-1, min-h-0), so its covers are whole.
          As the window gets shorter, the whitespace gives way first (top padding, then
          the gaps), then the headline (capped by height), and only then the covers; the
          open panel's words and purchase controls are never what gives. */}
      <Container
        className={cn(
          "flex flex-col gap-5 pt-5 pb-14 lg:h-[clamp(36rem,calc(100dvh-6.375rem),48rem)] lg:gap-6 lg:pb-4",
          "[@media(max-height:860px)]:lg:gap-4 [@media(max-height:860px)]:lg:pt-3",
          "[@media(max-height:760px)]:lg:gap-3 [@media(max-height:760px)]:lg:pt-2 [@media(max-height:760px)]:lg:pb-3",
        )}
      >
        <Suspense fallback={<div className="h-[13rem] shrink-0" />}>
          <Statement params={params} />
        </Suspense>
        <section aria-labelledby="edit-title" className="flex min-h-0 flex-1 flex-col gap-3">
          <GalleryHeading />
          <div className="min-h-0 flex-1">
            <Streamed fallback={<Skeleton className="h-[25rem] w-full rounded-none lg:h-full" />}>
              <Gallery />
            </Streamed>
          </div>
        </section>
        <p
          aria-hidden
          className="hidden shrink-0 items-center justify-between text-xs font-semibold text-ink-muted uppercase lg:flex"
        >
          <span>
            <T k="home.cue.next" />
          </span>
          <Arrow direction="down" className="size-3.5" />
        </p>
      </Container>

      {/* N° 02 on the same paper, a page turn rather than a new block: compact padding,
          its own masthead row instead of a band of colour. */}
      <Container className="py-10 lg:py-12">
        <Streamed fallback={<Skeleton className="h-[36rem] w-full rounded-none" />}>
          <BestsellerIndex params={params} />
        </Streamed>
      </Container>

      <Streamed fallback={<Skeleton className="h-[40rem] w-full rounded-none" />}>
        <FeatureSpread />
      </Streamed>

      <Streamed fallback={<Skeleton className="h-[44rem] w-full rounded-none" />}>
        <Moods params={params} />
      </Streamed>

      <Streamed fallback={<Skeleton className="h-[60rem] w-full rounded-none" />}>
        <CollectionSpreads />
      </Streamed>

      {/* The practical end of the page: the opt-in (or the reader's own shelves) and the
          shop's facts, compact, right before the footer. */}
      <Container className="grid gap-8 pt-8 pb-10 lg:gap-10 lg:pt-10 lg:pb-12">
        {/* Per reader, in the browser: nothing for a first-time guest. */}
        <PersonalShelves />
        <ShoppingInfo />
      </Container>
    </>
  );
}
