"use client";

import type { FollowedAuthor } from "@shelfwise/shared";
import { useRef } from "react";

import { pad2 } from "@/components/account/edition/edition-data";
import { RollingValue } from "@/components/account/edition/EditionMotion";
import { Link, useFormat, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { leave, useFlip } from "@/lib/use-flip";
import { cn } from "@/lib/utils";

import { useCircle, useWriter } from "./use-circle";
import {
  CoverStrip,
  FollowToggle,
  PhotoCredit,
  Portrait,
  ViewAuthor,
  WriterMeta,
} from "./WriterParts";
import { type CircleComposition, circleComposition } from "./writers";

const LIST: Record<CircleComposition, string> = {
  profiles: "grid",
  directory: "grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4",
  list: "grid border-t border-ink md:grid-cols-2 md:gap-x-10",
};

/**
 * ★ The reader's circle, set as a contributors' page: up to three writers as spacious
 * profiles (portrait, the name large in the italic serif, what they write, a line of
 * their real books, since when), up to twelve as a directory of portraits, more as a
 * compact list. Warm paper and thin rules; the portraits and covers bring the colour.
 *
 * Unfollowing: the writer fades and shrinks to 97% (170ms) and leaves, the others glide
 * into place (FLIP, 400ms) and the count rolls; if the API refuses, they come back with a
 * toast. Focus moves to the neighbour's Follow button. A newly followed writer rises in.
 */
export function CircleProfiles({ items }: { items: FollowedAuthor[] }) {
  const t = useT();
  const circle = useCircle();
  const listRef = useRef<HTMLUListElement>(null);
  const composition = circleComposition(items.length);
  useFlip(listRef, items.map((i) => i.author.slug).join("|"), composition);

  const unfollow = async (slug: string) => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-flip="${CSS.escape(slug)}"]`);
    const neighbour = (el?.nextElementSibling ?? el?.previousElementSibling) as HTMLElement | null;
    const out = leave(el);
    await out.done;
    try {
      await circle.setFollowing({ slug }, false);
      if (neighbour) neighbour.querySelector<HTMLElement>("button[aria-pressed]")?.focus();
      // The last writer left: the page recomposes; focus goes to "Find an author…".
      else
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>('input[type="search"][autocomplete="off"]')?.focus(),
        );
    } catch {
      out.restore();
      throw new Error("refused");
    }
  };

  return (
    <section aria-labelledby="circle-title" className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink pb-2">
        <h2 id="circle-title" className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">
          {t("circle.yours")}
        </h2>
        <p className="text-sm text-ink-muted tabular-nums">
          <RollingValue
            value={t(items.length === 1 ? "circle.count.one" : "circle.count.other", {
              count: pad2(items.length),
            })}
          />
        </p>
      </div>
      <ul ref={listRef} className={cn("relative", LIST[composition])}>
        {items.map((item, i) => (
          <li key={item.author.slug} data-flip={item.author.slug}>
            {composition === "profiles" ? (
              <Profile item={item} n={i + 1} onUnfollow={unfollow} />
            ) : composition === "directory" ? (
              <Tile item={item} onUnfollow={unfollow} />
            ) : (
              <Row item={item} onUnfollow={unfollow} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

type Props = { item: FollowedAuthor; onUnfollow: (slug: string) => Promise<void> };

function Since({ at }: { at: string }) {
  const t = useT();
  const format = useFormat();
  return <>{t("circle.since", { date: format.shortDate(at) })}</>;
}

/** Up to three: a spacious profile across the page. */
function Profile({ item, n, onUnfollow }: Props & { n: number }) {
  const { author } = item;
  const { card } = useWriter(author.slug);
  return (
    <article className="group/writer grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-5 gap-y-4 border-b border-line py-5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-x-8 lg:grid-cols-[8.5rem_minmax(0,1fr)_auto] lg:items-start">
      <figure className="row-span-2 grid content-start gap-1.5 lg:row-span-1">
        <Portrait name={author.name} photo={author.photo} sizes="(min-width: 640px) 136px, 104px" />
        {author.photo && <PhotoCredit photo={author.photo} />}
      </figure>
      <div className="grid min-w-0 content-start gap-2">
        <p className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase">
          {pad2(n)} <span aria-hidden>/</span> <Since at={item.followedAt} />
        </p>
        <h3 className="font-editorial text-[clamp(2rem,1.5rem+1.6vw,3rem)] leading-[0.95] [overflow-wrap:anywhere] italic">
          <Link
            href={routes.author(author.slug)}
            className="underline decoration-transparent decoration-1 underline-offset-[6px] transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {author.name}
          </Link>
        </h3>
        <WriterMeta card={card ?? { ...cardBase(item), genres: [], covers: [] }} />
        {card && card.covers.length > 0 && (
          <div className="pt-1">
            <CoverStrip covers={card.covers} />
          </div>
        )}
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-3 lg:col-start-auto lg:flex-col lg:items-end">
        <FollowToggle name={author.name} following onToggle={() => onUnfollow(author.slug)} />
        <ViewAuthor slug={author.slug} name={author.name} />
      </div>
    </article>
  );
}

/** Four to twelve: a directory of portraits. */
function Tile({ item, onUnfollow }: Props) {
  const { author } = item;
  const { card } = useWriter(author.slug);
  return (
    <article className="group/writer grid content-start gap-2.5">
      <figure className="grid gap-1.5">
        <Portrait
          name={author.name}
          photo={author.photo}
          shape="wide"
          sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 45vw"
        />
        {author.photo && <PhotoCredit photo={author.photo} className="line-clamp-2" />}
      </figure>
      <h3 className="font-editorial text-[1.625rem] leading-[1.02] [overflow-wrap:anywhere] italic">
        <Link
          href={routes.author(author.slug)}
          className="underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {author.name}
        </Link>
      </h3>
      <WriterMeta
        card={card ?? { ...cardBase(item), genres: [], covers: [] }}
        className="text-[0.8125rem]"
      />
      {card && card.covers.length > 0 && <CoverStrip covers={card.covers.slice(0, 3)} size="sm" />}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <FollowToggle name={author.name} following onToggle={() => onUnfollow(author.slug)} />
        <ViewAuthor slug={author.slug} name={author.name} compact />
      </div>
    </article>
  );
}

/** Thirteen and more: a compact list. */
function Row({ item, onUnfollow }: Props) {
  const { author } = item;
  const t = useT();
  return (
    <article className="group/writer grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-line py-3">
      <Portrait name={author.name} photo={author.photo} sizes="44px" />
      <div className="grid min-w-0 gap-0.5">
        <Link
          href={routes.author(author.slug)}
          className="truncate font-editorial text-xl text-ink italic underline decoration-transparent underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {author.name}
        </Link>
        <p className="truncate text-xs text-ink-muted">
          {t(item.bookCount === 1 ? "circle.books.one" : "circle.books.other", {
            count: item.bookCount,
          })}
          {" · "}
          <Since at={item.followedAt} />
        </p>
      </div>
      <FollowToggle name={author.name} following onToggle={() => onUnfollow(author.slug)} />
    </article>
  );
}

/** What the Following list itself knows, until the author's page data arrives. */
const cardBase = (item: FollowedAuthor) => ({
  slug: item.author.slug,
  name: item.author.name,
  photo: item.author.photo,
  bookCount: item.bookCount,
});
