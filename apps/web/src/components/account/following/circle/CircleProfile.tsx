"use client";

import { Link } from "@/i18n/client/Link";
import { pad2 } from "@/lib/pad2";
import { routes } from "@/lib/routes";

import { useWriter } from "../use-writer";
import { CoverStrip } from "../writer/CoverStrip";
import { FollowToggle } from "../writer/FollowToggle";
import { PhotoCredit } from "../writer/PhotoCredit";
import { Portrait } from "../writer/Portrait";
import { ViewAuthor } from "../writer/ViewAuthor";
import { WriterMeta } from "../writer/WriterMeta";
import type { CircleEntryProps } from "./circle.types";
import { fallbackCard } from "./fallbackCard";
import { FollowedSince } from "./FollowedSince";

export function CircleProfile({ item, n, onUnfollow }: CircleEntryProps & { n: number }) {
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
          {pad2(n)} <span aria-hidden>/</span> <FollowedSince at={item.followedAt} />
        </p>
        <h3 className="font-editorial text-[clamp(2rem,1.5rem+1.6vw,3rem)] leading-[0.95] [overflow-wrap:anywhere] italic">
          <Link
            href={routes.author(author.slug)}
            className="underline decoration-transparent decoration-1 underline-offset-[6px] transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {author.name}
          </Link>
        </h3>
        <WriterMeta card={card ?? fallbackCard(item)} />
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
