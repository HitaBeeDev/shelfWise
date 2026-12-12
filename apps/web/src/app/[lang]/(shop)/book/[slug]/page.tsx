import { Suspense } from "react";

import { BookSkeleton } from "@/components/shop/book/BookSkeleton";
import { BookGridSkeleton } from "@/components/shop/BookGrid/BookGridSkeleton";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";

import { BookFromParams } from "./BookFromParams";
import { BookReviewsFromParams } from "./BookReviewsFromParams";
import { generateBookMetadata } from "./generateBookMetadata";
import { SimilarBooksFromParams } from "./SimilarBooksFromParams";

export const generateMetadata = generateBookMetadata;

/**
 * The shell is static; the book, similar books and reviews stream in independently.
 */
export default function BookPage({ params }: PageProps<"/[lang]/book/[slug]">) {
  return (
    // Phones: room at the bottom for the sticky buy bar, so it never covers the last lines.
    <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] gap-16 px-4 pt-8 pb-28 sm:px-6 md:pb-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <SectionErrorBoundary title={<T k="bookPage.error" />}>
          <Suspense fallback={<BookSkeleton />}>
            <BookFromParams params={params} />
          </Suspense>
        </SectionErrorBoundary>
      </div>

      <section aria-labelledby="similar-heading" className="grid gap-5">
        <h2 id="similar-heading" className="font-serif text-3xl tracking-tight">
          <T k="bookPage.similar" />
        </h2>
        <SectionErrorBoundary title={<T k="bookPage.errorSimilar" />}>
          <Suspense fallback={<BookGridSkeleton count={5} />}>
            <SimilarBooksFromParams params={params} />
          </Suspense>
        </SectionErrorBoundary>
      </section>

      <Suspense fallback={null}>
        <BookReviewsFromParams params={params} />
      </Suspense>
    </div>
  );
}
