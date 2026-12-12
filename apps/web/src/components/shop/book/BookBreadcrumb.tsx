import type { BookDetail } from "@shelfwise/shared";

import { GenreName } from "@/i18n/client/GenreName";
import { Link } from "@/i18n/client/Link";
import type { TFunction } from "@/i18n/messages/messages.types";
import { routes } from "@/lib/routes";

interface BookBreadcrumbProps {
  title: string;
  genre: BookDetail["genre"];
  t: TFunction;
}

export function BookBreadcrumb({ title, genre, t }: BookBreadcrumbProps) {
  return (
    <nav aria-label={t("bookPage.breadcrumb")} className="text-sm text-ink-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href={routes.books()} className="hover:text-ink">
            {t("nav.books")}
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li>
          <Link href={routes.genre(genre.slug)} className="hover:text-ink">
            <GenreName slug={genre.slug} name={genre.name} />
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li aria-current="page" className="max-w-full truncate text-ink">
          {title}
        </li>
      </ol>
    </nav>
  );
}
