import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";

import type { CoverRef } from "../data/writer.types";

export function CoverStrip({ covers, size = "md" }: { covers: CoverRef[]; size?: "sm" | "md" }) {
  if (covers.length === 0) return null;
  return (
    <ul className="flex items-end gap-2">
      {covers.map((b) => (
        <li key={b.id} className={size === "md" ? "w-14 sm:w-16" : "w-10"}>
          <Link
            href={routes.book(b.slug)}
            className="block transition-[translate] duration-(--motion-hover) ease-page hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:translate-none"
          >
            <BookCover
              title={b.title}
              authorNames={b.authorNames}
              coverId={b.coverId}
              imageUrl={b.coverUrl}
              genreSlug={b.genre.slug}
              sizes="64px"
              coverSize="M"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
