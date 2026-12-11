import type { GenreTree } from "@shelfwise/shared";

import { GenreName } from "@/i18n/client/GenreName";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { GenreLink } from "./GenreLink";

/**
 * Folds like the filter groups: open when you are inside it, closed on "All books", so the
 * other filters stay in view.
 */
export function GenreFamily({
  group,
  genreSlug,
}: {
  group: GenreTree[number];
  genreSlug?: string;
}) {
  const inside = group.slug === genreSlug || group.children.some((c) => c.slug === genreSlug);
  return (
    <details data-filter-group="" open={inside} className="group/fam border-b border-ink/20">
      <summary className="flex h-9 cursor-pointer list-none items-baseline justify-between gap-3 pt-1.5 font-editorial text-[1.375rem] leading-tight italic focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        <GenreName slug={group.slug} name={group.name} />
        <span className="flex items-center gap-2 font-sans text-xs text-ink-muted not-italic tabular-nums">
          <span aria-hidden className="relative size-2.5 text-ink">
            <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
            <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-[scale] duration-(--motion-standard) ease-page group-open/fam:scale-y-0" />
          </span>
        </span>
      </summary>
      <div data-filter-body="" className="grid pb-2">
        <GenreLink
          href={routes.genre(group.slug)}
          active={group.slug === genreSlug}
          label={
            <span className="font-semibold">
              <T k="catalog.all" /> <GenreName slug={group.slug} name={group.name} />
            </span>
          }
        />
        {group.children.map((child) => (
          <GenreLink
            key={child.id}
            href={routes.genre(child.slug)}
            active={child.slug === genreSlug}
            label={<GenreName slug={child.slug} name={child.name} />}
          />
        ))}
      </div>
    </details>
  );
}
