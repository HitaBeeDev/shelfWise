import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";

import type { Mood } from "../home-data/load-moods";

export function MoodLeadCover({ book }: { book: Mood["books"][number] }) {
  return (
    <Link
      href={routes.book(book.slug)}
      tabIndex={-1}
      aria-hidden
      className="group/lead relative block aspect-[2/3] h-[clamp(17rem,40dvh,22rem)] transition-[clip-path,translate] duration-[400ms] ease-page [clip-path:inset(-40px_-40px_-40px_-40px)] starting:translate-x-2.5 starting:[clip-path:inset(0_0_0_100%)]"
    >
      <span className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-(--motion-standard) ease-page group-hover/lead:-translate-y-1 group-hover/lead:scale-[1.02] motion-reduce:scale-100!">
        <BookCover
          title={book.title}
          authorNames={book.authorNames}
          coverId={book.coverId}
          imageUrl={book.coverUrl}
          genreSlug={book.genre.slug}
          fit="contain"
          sizes="(min-width: 1024px) 240px, 60vw"
          className="absolute inset-0 aspect-auto h-full"
        />
      </span>
    </Link>
  );
}
