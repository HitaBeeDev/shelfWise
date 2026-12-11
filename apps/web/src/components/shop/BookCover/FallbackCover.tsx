"use client";

import { useT } from "@/i18n/client/use-t";
import { coverColour } from "@/lib/cover-colour";
import { cn } from "@/lib/utils";

import { BookCoverProps } from "./BookCover.types";

export function FallbackCover({
  title,
  authorNames,
  genreSlug,
}: Pick<BookCoverProps, "title" | "authorNames" | "genreSlug">) {
  const t = useT();
  return (
    <div
      role="img"
      aria-label={t("cover.byline", { title, authors: authorNames })}
      className={cn(
        "absolute inset-0 flex flex-col justify-between p-[9cqw] text-cover-text",
        coverColour(genreSlug ?? title),
      )}
    >
      <div aria-hidden className="grid gap-[4cqw]">
        <span className="h-px w-1/3 bg-cover-text/60" />
        <span className="line-clamp-5 font-serif text-[12cqw] leading-[1.08] font-medium text-balance">
          {title}
        </span>
      </div>
      <span
        aria-hidden
        className="line-clamp-2 text-[6.5cqw] leading-snug tracking-wider uppercase opacity-85"
      >
        {authorNames}
      </span>
    </div>
  );
}
