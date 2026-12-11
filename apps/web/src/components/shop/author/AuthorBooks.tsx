import type { AuthorSeries, ProductSummary } from "@shelfwise/shared";

import { BookGrid } from "@/components/shop/BookGrid/BookGrid";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { groupAuthorBooks } from "@/lib/author-books";
import { routes } from "@/lib/routes";

interface AuthorBooksProps {
  books: ProductSummary[];
  series: AuthorSeries[];
}

export function AuthorBooks({ books, series }: AuthorBooksProps) {
  const groups = groupAuthorBooks(books, series);
  if (groups.series.length === 0) return <BookGrid books={books} priorityCount={4} />;
  return (
    <div className="grid gap-12">
      {groups.series.map((s, i) => (
        <section key={s.slug} aria-labelledby={`series-${s.slug}`} className="grid gap-4">
          <h2 id={`series-${s.slug}`} className="font-serif text-2xl">
            <Link href={routes.series(s.slug)} className="hover:underline">
              {s.name}
            </Link>
          </h2>
          <BookGrid books={s.books} priorityCount={i === 0 ? 4 : 0} />
        </section>
      ))}
      {groups.other.length > 0 && (
        <section aria-labelledby="other-books" className="grid gap-4">
          <h2 id="other-books" className="font-serif text-2xl">
            <T k="authorPage.otherBooks" />
          </h2>
          <BookGrid books={groups.other} />
        </section>
      )}
    </div>
  );
}
