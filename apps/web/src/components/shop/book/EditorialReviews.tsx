import type { EditorialReview } from "@shelfwise/shared";

import { T } from "@/i18n/client";

/**
 * ★ Short quotes from reviews of this edition (CHECKLIST 25.1), entered by staff with
 * the source named; a link to the full review where there is one. The quote is in the
 * book's language more often than not, so it carries it. Nothing when there are none.
 */
export function EditorialReviews({ reviews, lang }: { reviews: EditorialReview[]; lang?: string }) {
  if (reviews.length === 0) return null;
  return (
    <section aria-labelledby="press-heading" className="grid gap-3">
      <h2 id="press-heading" className="font-serif text-2xl">
        <T k="press.title" />
      </h2>
      <ul className="grid gap-4">
        {reviews.map((review, i) => (
          <li key={i}>
            <figure className="grid gap-1.5 border-l-2 border-accent pl-4">
              <blockquote lang={lang} className="font-serif text-lg leading-snug text-pretty">
                <p>“{review.quote}”</p>
              </blockquote>
              <figcaption className="text-sm text-ink-muted">
                —{" "}
                {review.url ? (
                  <a
                    href={review.url}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                    className="underline hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <cite className="not-italic">{review.source}</cite>
                    <span className="sr-only">
                      {" "}
                      <T k="press.fullReview" />
                    </span>
                  </a>
                ) : (
                  <cite className="not-italic">{review.source}</cite>
                )}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
