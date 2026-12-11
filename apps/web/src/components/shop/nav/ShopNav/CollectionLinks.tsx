import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";
import { getCollections } from "@/lib/server-api/get-collections";

import { BookCover } from "../../BookCover/BookCover";
import { Arrow } from "../../home/Arrow";
import { navItemClass } from "../nav-styles";
import { discoverColumn, discoverHeading } from "./ShopNav.constants";

export async function CollectionLinks({ withCovers = false }: { withCovers?: boolean }) {
  const { items } = await getCollections();
  if (items.length === 0) return null;
  if (withCovers) {
    return (
      <div
        style={{ transitionDelay: "40ms" }}
        className={`${discoverColumn} grid content-start gap-3 border-t border-ink/15 px-5 pt-4 pb-4 lg:border-t-0 lg:border-l`}
      >
        <p className={discoverHeading}>
          <T k="nav.discover.collections" />
        </p>
        <ul className="grid">
          {items.slice(0, 4).map((c) => {
            const lead = c.books[0]?.book;
            return (
              <li key={c.slug} className="border-b border-ink/15 last:border-0">
                <Link
                  href={routes.collection(c.slug)}
                  className="group/col flex items-center gap-3.5 px-1 py-2 text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                >
                  <span aria-hidden className="w-9 shrink-0">
                    {lead && (
                      <span className="block origin-bottom transition-[translate,scale] duration-200 ease-page group-hover/col:-translate-y-0.5 group-hover/col:scale-[1.035] group-focus-visible/col:-translate-y-0.5 group-focus-visible/col:scale-[1.035] motion-reduce:transition-none">
                        <BookCover
                          title={lead.title}
                          authorNames={lead.authorNames}
                          coverId={lead.coverId}
                          imageUrl={lead.coverUrl}
                          genreSlug={lead.genre.slug}
                          coverSize="M"
                          sizes="36px"
                        />
                      </span>
                    )}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate text-[0.9375rem] leading-snug font-medium underline decoration-transparent decoration-1 underline-offset-[3px] transition-[text-decoration-color] duration-200 ease-page group-hover/col:decoration-current group-focus-visible/col:decoration-current">
                      {c.title}
                    </span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {c.books.length === 1 ? (
                        <T k="books.count.one" />
                      ) : (
                        <T k="books.count.other" vars={{ count: c.books.length }} />
                      )}
                    </span>
                  </span>
                  <Arrow className="size-3.5 text-ink/70 transition-[translate,color] duration-200 ease-page group-hover/col:translate-x-[3px] group-hover/col:text-ink group-focus-visible/col:translate-x-[3px] motion-reduce:transition-none" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  return (
    <>
      <p className="mt-2 border-t border-line px-3 pt-3 pb-1 text-xs text-ink-muted">
        <T k="nav.collections" />
      </p>
      <ul className="grid gap-0.5">
        {items.map((c) => (
          <li key={c.slug}>
            <Link href={routes.collection(c.slug)} className={navItemClass}>
              {c.title}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
