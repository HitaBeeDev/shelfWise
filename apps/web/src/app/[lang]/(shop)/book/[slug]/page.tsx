import {
  type BookDetail,
  coverImageUrl,
  type ProductSummary,
  productSummarySchema,
} from "@shelfwise/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";

import { AlreadyOwned, BookShelfPicker } from "@/components/bookshelf/BookShelfBox";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";
import { AddToCart } from "@/components/shop/book/AddToCart";
import { AwardHighlight, Awards } from "@/components/shop/book/Awards";
import { BookJsonLd } from "@/components/shop/book/BookJsonLd";
import { ClampedText } from "@/components/shop/book/ClampedText";
import { CoverZoom } from "@/components/shop/book/CoverZoom";
import { DeliveryEstimate } from "@/components/shop/book/DeliveryEstimate";
import { EditorialReviews } from "@/components/shop/book/EditorialReviews";
import { NotifyMe } from "@/components/shop/book/NotifyMe";
import { OtherFormats } from "@/components/shop/book/OtherFormats";
import { ReadOnline } from "@/components/shop/book/ReadOnline";
import { RememberView } from "@/components/shop/book/RememberView";
import { Reviews } from "@/components/shop/book/Reviews";
import { SeriesEyebrow, SeriesNav } from "@/components/shop/book/SeriesLine";
import { StickyBuyBar } from "@/components/shop/book/StickyBuyBar";
import { StockState } from "@/components/shop/book/StockState";
import { TableOfContents } from "@/components/shop/book/TableOfContents";
import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { PriceTag, TaxNote } from "@/components/shop/PriceTag";
import { RatingStars } from "@/components/shop/RatingStars";
import { SaveToWishlist } from "@/components/shop/wishlist/SaveToWishlist";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { withdrawalNote } from "@/content/withdrawal";
import { GenreName, Link, T } from "@/i18n/client";
import { INTL_LOCALE, type Locale, localizeHref } from "@/i18n/config";
import { genreNameIn, getT, type TFunction } from "@/i18n/messages";
import { defaultOpenGraph, getLang, localeAlternates } from "@/i18n/server";
import { openLibraryIsbnUrl, routes } from "@/lib/routes";
import { getBook, getSimilarBooks } from "@/lib/server-api";

type Props = PageProps<"/[lang]/book/[slug]">;

/**
 * Only what the cart needs goes to the client component, not the whole description: the
 * shared summary schema keeps exactly its fields (CHECKLIST 18: no hand-written copy).
 */
const toSummary = (book: BookDetail): ProductSummary => productSummarySchema.parse(book);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await getLang(params);
  const t = getT(lang);
  const book = await getBook((await params).slug);
  if (!book) return { title: t("bookPage.notFound") };
  const by = book.authors
    .filter((a) => a.role === "AUTHOR")
    .map((a) => a.author.name)
    .join(", ");
  const description =
    (book.description.length > 160 ? `${book.description.slice(0, 157)}…` : book.description) ||
    undefined;
  const image = coverImageUrl(book) ?? undefined;
  return {
    title: t("bookPage.titleBy", { title: book.title, authors: by }),
    description,
    // One canonical URL per edition and language; other formats link to each other.
    alternates: localeAlternates(routes.book(book.slug), lang),
    // Rebuilt from the defaults (Open Graph replaces the layout's as a whole); the cover,
    // when there is one, replaces the shop's share image.
    openGraph: {
      ...defaultOpenGraph(lang),
      type: "book",
      title: book.title,
      description,
      url: localizeHref(routes.book(book.slug), lang),
      ...(image
        ? { images: [{ url: image, alt: t("common.coverOf", { title: book.title }) }] }
        : {}),
    },
  };
}

function Byline({ book, t }: { book: BookDetail; t: TFunction }) {
  const authors = book.authors.filter((a) => a.role === "AUTHOR");
  const others = book.authors.filter((a) => a.role !== "AUTHOR");
  const link =
    "font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-current";
  return (
    <p className="text-lg text-ink-muted">
      {t("bookPage.by")}{" "}
      {authors.map((a, i) => (
        <span key={a.author.id}>
          {i > 0 && (i === authors.length - 1 ? ` ${t("common.and")} ` : ", ")}
          <Link href={routes.author(a.author.slug)} className={link}>
            {a.author.name}
          </Link>
        </span>
      ))}
      {others.map((a) => (
        <span key={a.author.id} className="block text-sm">
          {t(a.role === "TRANSLATOR" ? "bookPage.translatedBy" : "bookPage.editedBy")}{" "}
          <Link href={routes.author(a.author.slug)} className={link}>
            {a.author.name}
          </Link>
        </span>
      ))}
    </p>
  );
}

function Details({ book, t, lang }: { book: BookDetail; t: TFunction; lang: Locale }) {
  /** Millimetres → "13.5" / "13,5" (centimetres). */
  const cm = (mm: number) =>
    (mm / 10).toLocaleString(INTL_LOCALE[lang], { maximumFractionDigits: 1 });
  // Edition details (CHECKLIST 25.1): each row only when the book has the value.
  const edition: [string, ReactNode][] = [
    ...(book.editionFeatures.length
      ? [
          [
            t("details.edition"),
            book.editionFeatures.map((f) => t(`edition.${f}`)).join(" · "),
          ] as [string, ReactNode],
        ]
      : []),
  ];
  const physical: [string, ReactNode][] = [
    ...(book.dimensions
      ? [
          [
            t("details.size"),
            `${cm(book.dimensions.heightMm)} × ${cm(book.dimensions.widthMm)} × ${cm(book.dimensions.depthMm)} cm`,
          ] as [string, ReactNode],
        ]
      : []),
    ...(book.weightGrams !== null
      ? [
          [t("details.weight"), `${book.weightGrams.toLocaleString(INTL_LOCALE[lang])} g`] as [
            string,
            ReactNode,
          ],
        ]
      : []),
    ...(book.readingAgeMin !== null
      ? [
          [t("details.readingAge"), t("details.ages", { age: book.readingAgeMin })] as [
            string,
            ReactNode,
          ],
        ]
      : []),
  ];
  const rows: [string, ReactNode][] = [
    [t("details.format"), t(`format.${book.format}.label`)],
    ...edition,
    [t("details.pages"), book.pages],
    ...physical,
    [t("details.language"), t(`language.${book.language}`)],
    [t("details.publisher"), book.publisher],
    [t("details.published"), book.publishedYear],
    [
      t("details.genre"),
      <Link
        key="genre"
        href={routes.genre(book.genre.slug)}
        className="underline decoration-line-strong underline-offset-4 hover:decoration-current"
      >
        <GenreName slug={book.genre.slug} name={book.genre.name} />
      </Link>,
    ],
    [
      t("details.isbn"),
      <span key="isbn" className="font-mono text-sm select-all">
        {book.isbn}
      </span>,
    ],
  ];
  return (
    <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Book({ params }: Pick<Props, "params">) {
  const book = await getBook((await params).slug);
  if (!book) notFound();
  const lang = book.language;
  const pageLang = await getLang(params);
  const t = getT(pageLang);
  // As <GenreName> shows it: translated when the shop has a name for the genre.
  const genreName = genreNameIn(pageLang, book.genre.slug, book.genre.name);

  return (
    <>
      <BookJsonLd book={book} lang={pageLang} />
      {/* The trail below, for search results ("Shelfwise › Books › Fantasy"). */}
      <BreadcrumbJsonLd
        lang={pageLang}
        crumbs={[
          { name: t("nav.books"), path: routes.books() },
          {
            name: genreName,
            path: routes.genre(book.genre.slug),
          },
          { name: book.title, path: routes.book(book.slug) },
        ]}
      />
      <RememberView bookId={book.id} />
      <nav aria-label={t("bookPage.breadcrumb")} className="text-sm text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={routes.books()} className="hover:text-ink">
              {t("nav.books")}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={routes.genre(book.genre.slug)} className="hover:text-ink">
              <GenreName slug={book.genre.slug} name={book.genre.name} />
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="truncate text-ink">
            {book.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="grid content-start gap-2">
          <CoverZoom
            title={book.title}
            authorNames={book.authorNames}
            coverId={book.coverId}
            coverUrl={book.coverUrl}
            genreSlug={book.genre.slug}
            morphName={`cover-${book.slug}`}
          />
          {book.coverId && !book.coverUrl && (
            <p className="text-center text-xs text-ink-muted">
              {t("bookPage.coverFrom")}{" "}
              <a
                href={openLibraryIsbnUrl(book.isbn)}
                rel="noopener"
                className="underline underline-offset-2 hover:text-ink"
              >
                Open Library
              </a>
            </p>
          )}
          <ReadOnline value={book.readOnline} title={book.title} />
        </div>

        <div className="grid content-start gap-6">
          <header className="grid gap-2">
            {book.series && <SeriesEyebrow series={book.series} />}
            <h1
              lang={lang}
              className="font-serif text-4xl leading-tight tracking-tight text-balance sm:text-5xl"
            >
              {book.title}
            </h1>
            {book.subtitle && (
              <p lang={lang} className="font-serif text-xl text-ink-muted">
                {book.subtitle}
              </p>
            )}
            <Byline book={book} t={t} />
            {book.ratingCount > 0 && (
              <a
                href="#reviews"
                className="justify-self-start rounded-xs hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
              </a>
            )}
            <AwardHighlight awards={book.awards} />
          </header>

          <div
            id="buy-box"
            className="grid gap-4 rounded-md border border-line bg-surface p-5 shadow-sm"
          >
            {/* The first decision: which edition (format, language). Price and stock below
                are for the one chosen. */}
            <OtherFormats book={book} />
            {/* Price and stock on one line (a long stock label wraps on the right, the row
                never breaks), the tax note under them, then when it arrives: one block. */}
            <div className="grid gap-3">
              <div className="grid gap-1">
                <div className="flex items-baseline justify-between gap-4">
                  <PriceTag cents={book.priceCents} size="lg" showTaxNote={false} />
                  <StockState
                    stock={book.stock}
                    outOfPrint={book.outOfPrint}
                    className="min-w-0 text-right"
                  />
                </div>
                <TaxNote />
              </div>
              <DeliveryEstimate stock={book.stock} />
            </div>
            <AddToCart
              product={toSummary(book)}
              unavailableLabel={t(
                book.outOfPrint
                  ? "availability.OUT_OF_PRINT"
                  : "availability.TEMPORARILY_UNAVAILABLE",
              )}
              actions={
                <>
                  <SaveToWishlist
                    book={toSummary(book)}
                    hasOtherFormats={book.otherEditions.some((e) => e.language === book.language)}
                  />
                  <BookShelfPicker productId={book.id} />
                </>
              }
            />
            {book.stock === 0 &&
              (book.outOfPrint ? (
                <p className="text-sm text-ink-muted">
                  {t("bookPage.outOfPrint")}
                  {book.otherEditions.some((e) => e.stock > 0) && t("bookPage.otherFormatMayBe")}
                </p>
              ) : (
                <NotifyMe slug={book.slug} title={book.title} />
              ))}
            {/* Small print, one row: "you already own this" (signed in, when it applies) and
                the withdrawal terms (when it can be bought). Empty rows collapse. */}
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-note text-ink-muted empty:hidden">
              <AlreadyOwned productId={book.id} />
              {book.stock > 0 && (
                <span>
                  {withdrawalNote(pageLang)}{" "}
                  <Link
                    href={routes.withdrawal()}
                    className="underline decoration-line-strong underline-offset-2 hover:text-ink hover:decoration-current"
                  >
                    {t("bookPage.withdrawalTerms")}
                  </Link>
                </span>
              )}
            </div>
          </div>

          {book.series && <SeriesNav series={book.series} />}

          {/* Open Library has no description in this edition's language yet: no empty section. */}
          {book.description.trim() && (
            <section aria-labelledby="about-heading" className="grid gap-3">
              <h2 id="about-heading" className="font-serif text-2xl">
                {t("bookPage.about")}
              </h2>
              <ClampedText
                text={book.description}
                lang={lang}
                className="max-w-prose text-lg leading-relaxed text-pretty text-ink"
              />
            </section>
          )}

          <EditorialReviews reviews={book.editorialReviews} lang={lang} />

          <Awards awards={book.awards} />

          <section aria-labelledby="details-heading" className="grid gap-3">
            <h2 id="details-heading" className="font-serif text-2xl">
              {t("bookPage.details")}
            </h2>
            <Details book={book} t={t} lang={pageLang} />
          </section>

          <TableOfContents entries={book.tableOfContents} lang={lang} />
        </div>
      </div>
      <StickyBuyBar product={toSummary(book)} targetId="buy-box" />
    </>
  );
}

async function Similar({ params }: Pick<Props, "params">) {
  const { items } = await getSimilarBooks((await params).slug);
  if (items.length === 0)
    return (
      <p className="text-ink-muted">
        <T k="bookPage.noSimilar" />
      </p>
    );
  return <BookGrid books={items.slice(0, 5)} />;
}

async function BookReviews({ params }: Pick<Props, "params">) {
  const book = await getBook((await params).slug);
  return book ? <Reviews slug={book.slug} title={book.title} /> : null;
}

function BookSkeleton() {
  return (
    <div aria-hidden className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
      <Skeleton className="mx-auto aspect-[2/3] w-full max-w-sm" />
      <div className="grid content-start gap-4">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  );
}

/**
 * Rendered per request (data is cached by tag; see lib/server-api). The shell, skeletons
 * included, is static; the book, "books like this" and reviews stream in independently.
 */
export default function BookPage({ params }: Props) {
  return (
    // Phones: room at the bottom for the sticky buy bar, so it never covers the last lines.
    <div className="mx-auto grid w-full max-w-7xl gap-16 px-4 pt-8 pb-28 sm:px-6 md:pb-8">
      <div className="grid gap-6">
        <SectionErrorBoundary title={<T k="bookPage.error" />}>
          <Suspense fallback={<BookSkeleton />}>
            <Book params={params} />
          </Suspense>
        </SectionErrorBoundary>
      </div>

      <section aria-labelledby="similar-heading" className="grid gap-5">
        <h2 id="similar-heading" className="font-serif text-3xl tracking-tight">
          <T k="bookPage.similar" />
        </h2>
        <SectionErrorBoundary title={<T k="bookPage.errorSimilar" />}>
          <Suspense fallback={<BookGridSkeleton count={5} />}>
            <Similar params={params} />
          </Suspense>
        </SectionErrorBoundary>
      </section>

      <Suspense fallback={null}>
        <BookReviews params={params} />
      </Suspense>
    </div>
  );
}
