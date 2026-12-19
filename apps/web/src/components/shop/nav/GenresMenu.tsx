"use client";

import { type CSSProperties, useRef } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { routes } from "@/lib/routes";

import { Arrow } from "../home/Arrow";
import { GenreGroupColumn } from "./genres-menu/GenreGroupColumn";
import { GenrePreview } from "./genres-menu/GenrePreview";
import type { MenuGroup } from "./genres-menu/genres-menu.types";
import { GENRES_MENU_CSS } from "./genres-menu/genres-menu-css";
import { useGenrePreview } from "./genres-menu/use-genre-preview";
import { useSeen } from "./genres-menu/use-seen";

/**
 * A genre's preview covers load when the open menu first shows that genre, so a page view
 * that never opens the menu costs nothing.
 */
export function GenresMenu({ groups }: { groups: MenuGroup[] }) {
  const all = groups.flatMap((g) => g.genres);
  const preview = useGenrePreview(all[0]?.slug ?? "");
  const previewRef = useRef<HTMLDivElement>(null);
  const seen = useSeen(previewRef);

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-[minmax(0,34fr)_minmax(0,30fr)_minmax(0,36fr)]">
      <style href="genres-menu" precedence="default">
        {GENRES_MENU_CSS}
      </style>
      {groups.map((group, k) => (
        <GenreGroupColumn
          key={group.slug}
          group={group}
          position={k}
          onIntend={preview.intend}
          onShow={preview.show}
          onLeave={preview.cancelIntent}
        />
      ))}
      {/* The preview: one genre at a time, all rendered stacked so its size never moves. */}
      <div
        ref={previewRef}
        data-gm-area=""
        style={{ "--k": 2 } as CSSProperties}
        className="relative hidden bg-lime text-[#171714] lg:grid"
      >
        {all.map((genre) => (
          <GenrePreview
            key={genre.slug}
            genre={genre}
            seen={seen}
            state={preview.stateOf(genre.slug)}
          />
        ))}
      </div>
      <Link
        href={routes.books()}
        className="group/all flex items-center justify-between gap-4 border-t border-ink/15 bg-[#171714] px-5 py-3 text-[0.8125rem] font-bold tracking-[0.02em] text-[#f3f0e7] uppercase transition-colors duration-(--motion-fast) hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime sm:col-span-2 lg:col-span-3"
      >
        <T k="home.edit.all" />
        <Arrow className="size-4 text-lime transition-[translate] duration-(--motion-fast) ease-page group-hover/all:translate-x-1" />
      </Link>
    </div>
  );
}
