import type { BookDetail, ProductSummary } from "@shelfwise/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { type ReactNode, Suspense } from "react";

import { AddToCart } from "@/components/shop/book/AddToCart";
import { BookJsonLd } from "@/components/shop/book/BookJsonLd";
import { OtherFormats } from "@/components/shop/book/OtherFormats";
import { Reviews } from "@/components/shop/book/Reviews";
import { StockState } from "@/components/shop/book/StockState";
import { BookCover } from "@/components/shop/BookCover";
import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { PriceTag } from "@/components/shop/PriceTag";
import { RatingStars } from "@/components/shop/RatingStars";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { FORMAT_LABEL, LANGUAGE_LABEL, openLibraryIsbnUrl, routes } from "@/lib/routes";
import { getBook, getSimilarBooks } from "@/lib/server-api";

type Props = PageProps<"/book/[slug]">;

/** Only what the cart needs goes to the client component, not the whole description. */
function toSummary(book: BookDetail): ProductSummary {
  const { id, slug, workId, title, authorNames, format, language, pages } = book;
  const { priceCents, stock, coverId, coverUrl, genre, ratingAvg, ratingCount } = book;
  return {
    id,
    slug,
    workId,
    title,
    authorNames,
    format,
    language,
    pages,
    priceCents,
    stock,
    coverId,
    coverUrl,
    genre,
    ratingAvg,
    ratingCount,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = await getBook((await params).slug);
  if (!book) return { title: "Book not found" };
  const by = book.authors
    .filter((a) => a.role === "AUTHOR")
    .map((a) => a.author.name)
    .join(", ");
  const description =
    book.description.length > 160 ? `${book.description.slice(0, 157)}…` : book.description;
  const image =
    book.coverUrl ??
    (book.coverId ? `https://covers.openlibrary.org/b/id/${book.coverId}-L.jpg` : undefined);
  return {
    title: `${book.title} by ${by}`,
    description,
    // One canonical URL per edition; other formats link to each other.
    alternates: { canonical: routes.book(book.slug) },
    openGraph: {
      type: "book",
      title: book.title,
      description,
      url: routes.book(book.slug),
      ...(image ? { images: [{ url: image, alt: `Cover of ${book.title}` }] } : {}),
    },
  };
}

function Byline({ book }: { book: BookDetail }) {
  const authors = book.authors.filter((a) => a.role === "AUTHOR");
  const others = book.authors.filter((a) => a.role !== "AUTHOR");
  const link =
    "font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-current";
  return (
    <p className="text-lg text-ink-muted">
      by{" "}
      {authors.map((a, i) => (
        <span key={a.author.id}>
          {i > 0 && (i === authors.length - 1 ? " and " : ", ")}
          <Link href={routes.author(a.author.slug)} className={link}>
            {a.author.name}
          </Link>
        </span>
      ))}
      {others.map((a) => (
        <span key={a.author.id} className="block text-sm">
          {a.role === "TRANSLATOR" ? "Translated by" : "Edited by"}{" "}
          <Link href={routes.author(a.author.slug)} className={link}>
            {a.author.name}
          </Link>
        </span>
      ))}
    </p>
  );
}

function Details({ book }: { book: BookDetail }) {
  const rows: [string, ReactNode][] = [
    ["Format", FORMAT_LABEL[book.format]],
    ["Pages", book.pages],
    [
      "Language",
      <span key="lang" lang={book.language}>
        {LANGUAGE_LABEL[book.language]}
      </span>,
    ],
    ["Publisher", book.publisher],
    ["Published", book.publishedYear],
    [
      "Genre",
      <Link
        key="genre"
        href={routes.genre(book.genre.slug)}
        className="underline decoration-line-strong underline-offset-4 hover:decoration-current"
      >
        {book.genre.name}
      </Link>,
    ],
    [
      "ISBN",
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

  return (
    <>
      <BookJsonLd book={book} />
      <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href={routes.books()} className="hover:text-ink">
              Books
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={routes.genre(book.genre.slug)} className="hover:text-ink">
              {book.genre.name}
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
          <BookCover
            title={book.title}
            authorNames={book.authorNames}
            coverId={book.coverId}
            imageUrl={book.coverUrl}
            genreSlug={book.genre.slug}
            sizes="(min-width: 768px) 40vw, 90vw"
            priority
            className="mx-auto max-w-sm"
          />
          {book.coverId && !book.coverUrl && (
            <p className="text-center text-xs text-ink-muted">
              Cover from{" "}
              <a
                href={openLibraryIsbnUrl(book.isbn)}
                rel="noopener"
                className="underline underline-offset-2 hover:text-ink"
              >
                Open Library
              </a>
            </p>
          )}
        </div>

        <div className="grid content-start gap-6">
          <header className="grid gap-2">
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
            <Byline book={book} />
            {book.ratingCount > 0 && (
              <a
                href="#reviews"
                className="justify-self-start rounded-xs hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                <RatingStars rating={book.ratingAvg} count={book.ratingCount} />
              </a>
            )}
          </header>

          <div className="grid gap-4 rounded-md border border-line bg-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <PriceTag cents={book.priceCents} size="lg" />
              <StockState stock={book.stock} />
            </div>
            <AddToCart product={toSummary(book)} />
            <OtherFormats book={book} />
          </div>

          <section aria-labelledby="about-heading" className="grid gap-3">
            <h2 id="about-heading" className="font-serif text-2xl">
              About this book
            </h2>
            <p lang={lang} className="max-w-prose text-lg leading-relaxed text-pretty text-ink">
              {book.description}
            </p>
          </section>

          <section aria-labelledby="details-heading" className="grid gap-3">
            <h2 id="details-heading" className="font-serif text-2xl">
              Details
            </h2>
            <Details book={book} />
          </section>
        </div>
      </div>
    </>
  );
}

async function Similar({ params }: Pick<Props, "params">) {
  const { items } = await getSimilarBooks((await params).slug);
  if (items.length === 0)
    return <p className="text-ink-muted">Nothing similar on the shelves right now.</p>;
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
    <div className="mx-auto grid w-full max-w-7xl gap-16 px-4 py-8 sm:px-6">
      <div className="grid gap-6">
        <SectionErrorBoundary title="Couldn't load this book">
          <Suspense fallback={<BookSkeleton />}>
            <Book params={params} />
          </Suspense>
        </SectionErrorBoundary>
      </div>

      <section aria-labelledby="similar-heading" className="grid gap-5">
        <h2 id="similar-heading" className="font-serif text-3xl tracking-tight">
          Books like this
        </h2>
        <SectionErrorBoundary title="Couldn't load similar books">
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
