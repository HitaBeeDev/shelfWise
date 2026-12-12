import { notFound } from "next/navigation";

import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd/BreadcrumbJsonLd";
import { Awards } from "@/components/shop/book/Awards/Awards";
import { BookBreadcrumb } from "@/components/shop/book/BookBreadcrumb";
import { BookBuyBox } from "@/components/shop/book/BookBuyBox";
import { BookCoverColumn } from "@/components/shop/book/BookCoverColumn";
import { BookDetailsList } from "@/components/shop/book/BookDetailsList";
import { BookHeader } from "@/components/shop/book/BookHeader";
import { BookJsonLd } from "@/components/shop/book/BookJsonLd/BookJsonLd";
import { ClampedText } from "@/components/shop/book/ClampedText";
import { EditorialReviews } from "@/components/shop/book/EditorialReviews";
import { RememberView } from "@/components/shop/book/RememberView";
import { SeriesNav } from "@/components/shop/book/SeriesLine/SeriesNav";
import { StickyBuyBar } from "@/components/shop/book/StickyBuyBar";
import { TableOfContents } from "@/components/shop/book/TableOfContents";
import { genreNameIn } from "@/i18n/messages/genre-name-in";
import { getT } from "@/i18n/messages/get-t";
import { getLang } from "@/i18n/server/get-lang";
import { toProductSummary } from "@/lib/book-summary";
import { routes } from "@/lib/routes";
import { getBook } from "@/lib/server-api/get-book";

type Params = PageProps<"/[lang]/book/[slug]">["params"];

export async function BookFromParams({ params }: { params: Params }) {
  const book = await getBook((await params).slug);
  if (!book) notFound();
  const lang = book.language;
  const pageLang = await getLang(params);
  const t = getT(pageLang);
  const summary = toProductSummary(book);

  return (
    <>
      <BookJsonLd book={book} />
      {/* The trail below, for search results ("Shelfwise › Books › Fantasy"). */}
      <BreadcrumbJsonLd
        lang={pageLang}
        crumbs={[
          { name: t("nav.books"), path: routes.books() },
          {
            name: genreNameIn(pageLang, book.genre.slug, book.genre.name),
            path: routes.genre(book.genre.slug),
          },
          { name: book.title, path: routes.book(book.slug) },
        ]}
      />
      <RememberView bookId={book.id} />
      <BookBreadcrumb title={book.title} genre={book.genre} t={t} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <BookCoverColumn book={book} t={t} />

        <div className="grid content-start gap-6">
          <BookHeader book={book} t={t} />
          <BookBuyBox book={book} summary={summary} t={t} pageLang={pageLang} />

          {book.series && <SeriesNav series={book.series} />}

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
            <BookDetailsList book={book} t={t} lang={pageLang} />
          </section>

          <TableOfContents entries={book.tableOfContents} lang={lang} />
        </div>
      </div>
      <StickyBuyBar product={summary} targetId="buy-box" />
    </>
  );
}
