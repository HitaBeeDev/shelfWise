"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useGenreName } from "@/i18n/client/use-genre-name";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { CoverState, Feature } from "./discovery.types";
import { FeatureSaveButton } from "./FeatureSaveButton";
import { quietProps } from "./quietProps";
import { staggerStyle } from "./staggerStyle";

export function FeatureInfo({
  feature: { book, line },
  state,
}: {
  feature: Feature;
  state: CoverState;
}) {
  const t = useT();
  const genreName = useGenreName();
  return (
    <div
      data-ed-info=""
      data-state={state}
      {...quietProps(state)}
      className={cn(
        "col-start-1 row-start-1 grid content-start gap-3",
        state === "off" && "invisible",
      )}
    >
      <p style={staggerStyle(0)} className="text-xs font-semibold uppercase">
        {genreName(book.genre.slug, book.genre.name)}
      </p>
      <div style={staggerStyle(1)} className="grid gap-1">
        <p className="line-clamp-3 font-editorial text-[clamp(1.5rem,1.2rem+0.9vw,2.125rem)] leading-[0.98] text-balance italic">
          <Link
            href={routes.book(book.slug)}
            className="decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171714]"
          >
            {book.title}
          </Link>
        </p>
        <p className="line-clamp-2 text-sm font-medium">{book.authorNames}</p>
      </div>
      {line && (
        <p
          style={staggerStyle(2)}
          className="line-clamp-2 border-l-2 border-[#171714] pl-3 text-sm leading-snug @2xl:line-clamp-3 @2xl:text-base"
        >
          {line}
        </p>
      )}
      <div style={staggerStyle(3)} className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        <FeatureSaveButton book={book} />
        <Link
          href={routes.book(book.slug)}
          className="group/view inline-flex items-center gap-1.5 text-xs font-bold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714] pointer-coarse:py-1"
        >
          {t("edition.discovery.view")}
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/view:translate-x-(--hover-nudge)" />
        </Link>
      </div>
    </div>
  );
}
