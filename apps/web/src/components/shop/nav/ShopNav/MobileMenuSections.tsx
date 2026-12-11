import { GenreName } from "@/i18n/client/GenreName";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";
import { getGenreTree } from "@/lib/server-api/get-genre-tree";

import { Arrow } from "../../home/Arrow";
import { navItemClass } from "../nav-styles";
import { CollectionLinksSafe } from "./CollectionLinksSafe";

/**
 * A failed lookup leaves the menu's fixed links on their own rather than breaking the
 * header.
 */
export async function MobileMenuSections() {
  const tree = await getGenreTree().catch(() => []);
  return (
    <>
      {tree.length > 0 && (
        <>
          <p className="mt-2 border-t border-line px-3 pt-3 pb-1 text-xs text-ink-muted">
            <T k="nav.genres" />
          </p>
          {/* Fiction and Non-fiction fold open to their genres and counts. */}
          <ul className="grid gap-0.5">
            {tree.map((parent) => (
              <li key={parent.slug}>
                <details className="group/fold">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 font-editorial text-lg italic focus-visible:outline-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
                    <GenreName slug={parent.slug} name={parent.name} />
                    <Arrow
                      direction="down"
                      className="size-3.5 transition-[rotate] duration-(--motion-fast) group-open/fold:rotate-[270deg]"
                    />
                  </summary>
                  <ul className="grid gap-0.5 pb-1">
                    <li>
                      <Link href={routes.genre(parent.slug)} className={navItemClass}>
                        <span className="font-semibold">
                          <GenreName slug={parent.slug} name={parent.name} />
                        </span>
                      </Link>
                    </li>
                    {[...parent.children]
                      .sort((x, y) => y.bookCount - x.bookCount)
                      .map((genre) => (
                        <li key={genre.slug}>
                          <Link href={routes.genre(genre.slug)} className={navItemClass}>
                            <span>
                              <GenreName slug={genre.slug} name={genre.name} />
                            </span>
                          </Link>
                        </li>
                      ))}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
      <CollectionLinksSafe />
    </>
  );
}
