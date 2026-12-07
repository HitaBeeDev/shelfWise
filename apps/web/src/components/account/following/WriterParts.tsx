"use client";

import type { AuthorPhoto } from "@shelfwise/shared";
import Image from "next/image";
import { useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { Link, useGenreName, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { type CoverRef, initials, type WriterCard } from "./writers";

/**
 * ★ A writer's portrait: their Wikimedia Commons photograph in black and white (a
 * restrained grayscale that warms a little on hover or focus, 250ms), cropped from the
 * top. Without a photograph (or if it fails to load), their initials in
 * the italic serif on a warm neutral field: never a broken image, never a stand-in face.
 * Always 4:5 as a portrait, or 3:2 ("wide") in a directory of several.
 */
export function Portrait({
  name,
  photo,
  sizes,
  shape = "portrait",
  className,
}: {
  name: string;
  photo: AuthorPhoto | null;
  sizes: string;
  /** "portrait" 4:5; "wide" 3:2, for a directory where several stand side by side. */
  shape?: "portrait" | "wide";
  className?: string;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={cn(
        "@container relative w-full overflow-hidden bg-[#e4dfd3] text-[#171714]",
        shape === "wide" ? "aspect-[3/2]" : "aspect-[4/5]",
        className,
      )}
    >
      {photo && !failed ? (
        <Image
          src={photo.url}
          alt={t("authorPage.portrait", { name })}
          fill
          sizes={sizes}
          onError={() => setFailed(true)}
          className="object-cover object-top contrast-[1.04] grayscale transition-[filter] duration-[250ms] ease-page group-focus-within/writer:grayscale-[0.75] group-hover/writer:grayscale-[0.75] motion-reduce:transition-none"
        />
      ) : (
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 grid place-items-center font-editorial leading-none tracking-[-0.02em] italic opacity-80",
            shape === "wide" ? "text-[22cqw]" : "text-[38cqw]",
          )}
        >
          {initials(name)}
        </span>
      )}
    </div>
  );
}

/** The attribution a Commons licence asks for: who, the licence (linked), the source. */
export function PhotoCredit({ photo, className }: { photo: AuthorPhoto; className?: string }) {
  const t = useT();
  const link = "underline decoration-current/40 underline-offset-2 hover:decoration-current";
  return (
    <p className={cn("text-[0.6875rem] leading-snug text-ink-muted", className)}>
      {t("circle.photoCredit")}
      {photo.credit ? `: ${photo.credit}` : ""},{" "}
      {photo.licenceUrl ? (
        <a href={photo.licenceUrl} rel="license noopener" target="_blank" className={link}>
          {photo.licence}
        </a>
      ) : (
        photo.licence
      )}
      {t("authorPage.via")}
      <a href={photo.sourceUrl} rel="noopener" target="_blank" className={link}>
        Wikimedia Commons
      </a>
    </p>
  );
}

/** "Thriller · Mystery & Crime · 23 books in the shop": only what the catalog says. */
export function WriterMeta({ card, className }: { card: WriterCard | null; className?: string }) {
  const t = useT();
  const genreName = useGenreName();
  if (!card) return <span className={cn("block h-4 w-40 bg-ink/8", className)} />;
  return (
    <p className={cn("text-sm text-ink-muted", className)}>
      {[
        ...card.genres.map((g) => genreName(g.slug, g.name)),
        t(card.bookCount === 1 ? "circle.books.one" : "circle.books.other", {
          count: card.bookCount,
        }),
      ].join(" · ")}
    </p>
  );
}

/** A few of the writer's real books, whole covers on one line, each linked to its page. */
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

/** "View author →": the way to their page, the arrow moving 4px on hover or focus. */
export function ViewAuthor({
  slug,
  name,
  compact,
}: {
  slug: string;
  name: string;
  compact?: boolean;
}) {
  const t = useT();
  return (
    <Link
      href={routes.author(slug)}
      aria-label={compact ? t("circle.viewName", { name }) : undefined}
      className="group/view inline-flex h-9 items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-ink uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {!compact && t("circle.view")}
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/view:translate-x-1 group-focus-visible/view:translate-x-1 motion-reduce:translate-none"
      >
        <path
          d="M2 8h11M9 4l4 4-4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
      </svg>
    </Link>
  );
}

/**
 * ★ The page's signature control: "+ Follow" ↔ "✓ Following". A toggle (aria-pressed)
 * named with the writer. The field and type change together (180ms); the plus turns a
 * quarter and fades as the check draws itself in (200ms). It answers the click at once
 * (the change is optimistic) and, while the API answers, ignores further clicks.
 */
export function FollowToggle({
  name,
  following,
  onToggle,
}: {
  name: string;
  following: boolean;
  onToggle: (next: boolean) => Promise<unknown>;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);

  const click = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onToggle(!following);
    } catch {
      // Rolled back; the toast says why.
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      aria-pressed={following}
      aria-label={t("circle.followName", { name })}
      aria-busy={busy || undefined}
      onClick={() => void click()}
      className={cn(
        "inline-flex h-9 min-w-[7.75rem] shrink-0 items-center justify-center gap-2 border px-3.5 text-xs font-semibold tracking-[0.06em] uppercase",
        "transition-[background-color,color,border-color] duration-[180ms] ease-page motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
        following
          ? "border-ink bg-ink text-paper hover:bg-ink/85"
          : "border-ink text-ink hover:bg-ink/6",
        busy && "cursor-progress",
      )}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0 overflow-visible">
        <path
          d="M8 2.5v11M2.5 8h11"
          stroke="currentColor"
          strokeWidth="1.8"
          className={cn(
            "origin-center transition-[opacity,rotate] duration-200 ease-page motion-reduce:transition-none",
            following ? "rotate-90 opacity-0" : "rotate-0 opacity-100",
          )}
        />
        <path
          d="M3 8.5l3.2 3L13 4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          pathLength={1}
          className={cn(
            "transition-[stroke-dashoffset] duration-200 ease-page [stroke-dasharray:1] motion-reduce:transition-none",
            following ? "delay-75 [stroke-dashoffset:0]" : "[stroke-dashoffset:1]",
          )}
        />
      </svg>
      {following ? t("circle.following") : t("circle.follow")}
    </button>
  );
}
