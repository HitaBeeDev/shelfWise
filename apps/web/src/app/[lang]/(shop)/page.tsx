import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { DiscoveryGrid, DiscoveryGridSkeleton } from "@/components/shop/home/DiscoveryGrid";
import { EditorialIntro } from "@/components/shop/home/EditorialIntro";
import { HomeMotion } from "@/components/shop/home/HomeMotion";
import { ShoppingInfo } from "@/components/shop/home/ShoppingInfo";
import { TrendingNow } from "@/components/shop/home/TrendingNow";
import { PersonalShelves } from "@/components/shop/personal/PersonalShelves";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client";
import { isLocale } from "@/i18n/config";
import { getLang, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]">["params"];

/** The site language is also the book language: German pages open with German books. */
async function languageOf(params: Params) {
  const { lang } = await params;
  return isLocale(lang) ? lang : "en";
}

/** The WebSite + shop JSON-LD, in the page's language. */
async function StructuredData({ params }: { params: Params }) {
  return <HomeJsonLd lang={await languageOf(params)} />;
}

async function Discovery({ params }: { params: Params }) {
  return <DiscoveryGrid language={await languageOf(params)} />;
}

/** The page's one column system: 1440px, 24 / 48 / 64px margins, shared with the header. */
function Container({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`mx-auto w-full max-w-shell px-6 md:px-12 xl:px-16 ${className ?? ""}`}>
      {children}
    </div>
  );
}

/** Title and description come from the layout; the page adds its language versions. */
export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: localeAlternates(routes.home(), await getLang(params)) };
}

/**
 * ★ The home page as a literary publication (docs/DESIGN.md "Home page"): a typographic
 * introduction with search, then the discovery grid (booksellers' pick, new releases,
 * reading by mood) in the first screen, then bestsellers, the reader's own shelves and
 * the shop's facts. The words and search are static; each data section streams in.
 */
export default function HomePage({ params }: PageProps<"/[lang]">) {
  return (
    <>
      <HomeMotion />
      <Suspense fallback={null}>
        <StructuredData params={params} />
      </Suspense>

      <Container className="grid gap-10 pt-8 pb-20 lg:gap-12 lg:pt-10 lg:pb-28">
        <EditorialIntro />
        <SectionErrorBoundary title={<T k="error.loadShelf" />}>
          <Suspense fallback={<DiscoveryGridSkeleton />}>
            <Discovery params={params} />
          </Suspense>
        </SectionErrorBoundary>
      </Container>

      <div className="bg-surface">
        <Container className="grid gap-24 py-20 lg:py-28">
          <SectionErrorBoundary title={<T k="error.loadBooks" />}>
            <Suspense
              fallback={<BookGridSkeleton count={6} className="lg:grid-cols-6 xl:grid-cols-6" />}
            >
              <TrendingNow />
            </Suspense>
          </SectionErrorBoundary>

          {/* Per reader, in the browser: nothing for a first-time guest. */}
          <PersonalShelves />

          <ShoppingInfo />
        </Container>
      </div>
    </>
  );
}
