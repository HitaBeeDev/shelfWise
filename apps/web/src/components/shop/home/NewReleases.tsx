"use client";

import { useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, T, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Release } from "./discovery-data";

/**
 * ★ Module B: new releases on warm stone. One arrival at a time, large; the others sit as
 * small covers beneath it (side by side, never stacked) and choosing one crossfades the
 * cover and its details. Text on stone is full ink: muted grey would be under 4.5:1.
 */
export function NewReleases({ releases }: { releases: Release[] }) {
  const t = useT();
  const [current, setCurrent] = useState(0);
  const release = releases[current] ?? releases[0]!;
  const { book } = release;
  const published = [release.publishedYear, release.publisher].filter(Boolean).join(" · ");

  return (
    <article
      aria-labelledby="releases-title"
      className="group/new flex h-full flex-col bg-bronze-soft p-6 text-ink sm:p-8"
    >
      <div className="flex items-baseline justify-between gap-4 border-b border-ink/25 pb-3 text-sm">
        <h2 id="releases-title" className="font-medium">
          <T k="home.releases.title" />
        </h2>
        <Link
          href={`${routes.books()}?sort=added`}
          className="group/all inline-flex items-center gap-1.5 rounded-xs underline decoration-ink/30 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <T k="home.releases.all" />
          <span
            aria-hidden
            className="transition-transform duration-200 ease-emphasis group-hover/all:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>

      <Link
        key={book.id}
        href={routes.book(book.slug)}
        className="group/book mt-6 grid flex-1 content-start gap-4 rounded-xs transition-opacity duration-500 ease-page focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring starting:opacity-0"
      >
        <span className="mx-auto block w-[62%] max-w-[13rem] overflow-hidden">
          <span className="block transition-transform duration-500 ease-emphasis group-hover/new:scale-[1.02] motion-reduce:transition-none">
            <BookCover
              title={book.title}
              authorNames={book.authorNames}
              coverId={book.coverId}
              imageUrl={book.coverUrl}
              genreSlug={book.genre.slug}
              sizes="(min-width: 1024px) 208px, 62vw"
            />
          </span>
        </span>
        <span className="grid gap-1">
          <span className="font-display text-[1.75rem] leading-[1.05] text-balance group-hover/book:underline">
            {book.title}
          </span>
          <span className="text-sm">{book.authorNames}</span>
          {published && (
            <span className="text-sm">{t("home.releases.published", { details: published })}</span>
          )}
          <span className="mt-1 font-medium tabular-nums">{formatCents(book.priceCents)}</span>
        </span>
      </Link>

      {releases.length > 1 && (
        <ul aria-label={t("home.releases.choose")} className="mt-6 flex gap-3">
          {releases.map((r, i) => (
            <li key={r.book.id} className="w-12">
              <button
                type="button"
                aria-pressed={i === current}
                aria-label={t("home.pick.show", { title: r.book.title })}
                onClick={() => setCurrent(i)}
                className={cn(
                  "block w-full rounded-xs pb-2 transition-opacity duration-200",
                  "border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  i === current
                    ? "border-ink opacity-100"
                    : "border-transparent opacity-55 hover:opacity-100",
                )}
              >
                <BookCover
                  title={r.book.title}
                  authorNames={r.book.authorNames}
                  coverId={r.book.coverId}
                  imageUrl={r.book.coverUrl}
                  genreSlug={r.book.genre.slug}
                  coverSize="M"
                  sizes="48px"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
