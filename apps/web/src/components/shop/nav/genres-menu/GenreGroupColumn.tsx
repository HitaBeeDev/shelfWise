import type { CSSProperties } from "react";

import { GenreName } from "@/i18n/client/GenreName";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";

import { Arrow } from "../../home/Arrow";
import type { MenuGroup } from "./genres-menu.types";

interface GenreGroupColumnProps {
  group: MenuGroup;
  position: number;
  onIntend: (slug: string) => void;
  onShow: (slug: string) => void;
  onLeave: () => void;
}

export function GenreGroupColumn({
  group,
  position,
  onIntend,
  onShow,
  onLeave,
}: GenreGroupColumnProps) {
  return (
    <div
      data-gm-area=""
      style={{ "--k": position } as CSSProperties}
      // Leaving the list for the preview keeps the preview as it is.
      onPointerLeave={onLeave}
      className="grid content-start gap-1 px-5 pt-5 pb-4"
    >
      <Link
        href={routes.genre(group.slug)}
        className="group/head mb-1 flex items-baseline justify-between gap-3 border-b border-ink/25 pb-2 font-editorial text-[clamp(1.625rem,1.2rem+0.8vw,2rem)] leading-none italic focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <GenreName slug={group.slug} name={group.name} />
        <Arrow className="size-3.5 -translate-x-1 opacity-0 transition-[opacity,translate] duration-(--motion-fast) ease-page group-hover/head:translate-x-0 group-hover/head:opacity-100 group-focus-visible/head:translate-x-0 group-focus-visible/head:opacity-100" />
      </Link>
      <ul className="grid">
        {group.genres.map((genre) => (
          <li key={genre.slug}>
            <Link
              href={routes.genre(genre.slug)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") onIntend(genre.slug);
              }}
              onFocus={() => onShow(genre.slug)}
              className="group/row relative flex h-9 items-center justify-between gap-4 px-2.5 text-[0.9375rem] text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
            >
              <span
                aria-hidden
                className="absolute inset-0 origin-left scale-x-0 bg-lime transition-transform duration-(--motion-fast) ease-page group-hover/row:scale-x-100 group-focus-visible/row:scale-x-100"
              />
              <span className="relative truncate transition-[translate] duration-(--motion-fast) ease-page group-hover/row:translate-x-1 group-focus-visible/row:translate-x-1">
                <GenreName slug={genre.slug} name={genre.name} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
