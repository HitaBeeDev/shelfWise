"use client";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import type { Mood } from "../home-data/load-moods";
import { ArrowLink } from "../SectionHead/ArrowLink";

interface MoodOthersProps {
  mood: Mood;
  others: Mood["books"];
  onFeature: (bookId: string) => void;
}

export function MoodOthers({ mood, others, onFeature }: MoodOthersProps) {
  const t = useT();
  return (
    <div className="grid gap-3 border-t border-current/30 pt-4">
      <p className="text-xs font-bold tracking-[0.02em] uppercase opacity-75">
        {t("home.mood.more")}
      </p>
      <ul className="flex gap-4">
        {others.map((book, k) => (
          <li key={`${mood.key}-${book.id}`}>
            <button
              type="button"
              aria-label={t("home.mood.show", { title: book.title })}
              onClick={() => onFeature(book.id)}
              style={{ transitionDelay: `${45 * (k + 1)}ms` }}
              className="group/other relative block aspect-[2/3] h-[clamp(6rem,13dvh,7.5rem)] rounded-xs transition-[clip-path,translate] duration-[400ms] ease-page [clip-path:inset(-40px_-40px_-40px_-40px)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current starting:translate-x-2.5 starting:[clip-path:inset(0_0_0_100%)]"
            >
              <span className="absolute inset-0 block origin-bottom transition-[translate,scale] duration-(--motion-standard) ease-page group-hover/other:-translate-y-1 group-hover/other:scale-[1.02] group-focus-visible/other:-translate-y-1 motion-reduce:scale-100!">
                <BookCover
                  title={book.title}
                  authorNames={book.authorNames}
                  coverId={book.coverId}
                  imageUrl={book.coverUrl}
                  genreSlug={book.genre.slug}
                  fit="contain"
                  sizes="96px"
                  className="absolute inset-0 aspect-auto h-full"
                />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <ArrowLink href={routes.search(mood.q)} size="sm" className="mt-2">
        {t("home.mood.seeAll", { count: mood.total })}
      </ArrowLink>
    </div>
  );
}
