import { type BookDetail, coverImageUrl } from "@shelfwise/shared";

import { JsonLd } from "@/components/seo/JsonLd";
import { merchantReturnPolicy, shippingDetails } from "@/components/seo/shop-terms";
import type { Locale } from "@/i18n/config";
import { SITE_URL } from "@/lib/env";
import { routes } from "@/lib/routes";

function coverUrl(book: BookDetail): string | undefined {
  return coverImageUrl(book) ?? undefined;
}

/**
 * schema.org `Book` + `Product` for search engines: ISBN, authors, format, price,
 * availability and rating, and the offer's shipping and return terms from the shop's own
 * rules (`SHIPPING`, `WITHDRAWAL_DAYS`). `JsonLd` escapes the text. Pure, for tests.
 */
export function bookGraph(book: BookDetail, lang: Locale = "en") {
  const url = `${SITE_URL}${routes.book(book.slug)}`;
  const authors = book.authors.filter((a) => a.role === "AUTHOR");
  const translators = book.authors.filter((a) => a.role === "TRANSLATOR");

  const data = {
    "@context": "https://schema.org",
    "@type": ["Book", "Product"],
    "@id": url,
    url,
    name: book.title,
    ...(book.subtitle ? { alternativeHeadline: book.subtitle } : {}),
    description: book.description,
    isbn: book.isbn,
    gtin13: book.isbn,
    sku: book.isbn,
    bookFormat: `https://schema.org/${book.format === "HARDCOVER" ? "Hardcover" : "Paperback"}`,
    numberOfPages: book.pages,
    inLanguage: book.language,
    datePublished: String(book.publishedYear),
    publisher: { "@type": "Organization", name: book.publisher },
    author: authors.map((a) => ({
      "@type": "Person",
      name: a.author.name,
      url: `${SITE_URL}${routes.author(a.author.slug)}`,
    })),
    ...(translators.length > 0
      ? { translator: translators.map((t) => ({ "@type": "Person", name: t.author.name })) }
      : {}),
    genre: book.genre.name,
    ...(coverUrl(book) ? { image: coverUrl(book) } : {}),
    offers: {
      "@type": "Offer",
      url,
      price: (book.priceCents / 100).toFixed(2),
      priceCurrency: "EUR",
      availability: `https://schema.org/${book.stock > 0 ? "InStock" : "OutOfStock"}`,
      itemCondition: "https://schema.org/NewCondition",
      shippingDetails: shippingDetails(book.priceCents),
      hasMerchantReturnPolicy: merchantReturnPolicy(lang),
    },
    ...(book.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: book.ratingAvg,
            reviewCount: book.ratingCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return data;
}

export function BookJsonLd({ book, lang }: { book: BookDetail; lang?: Locale }) {
  return <JsonLd data={bookGraph(book, lang)} />;
}
