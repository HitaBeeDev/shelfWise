"use client";

import { Link } from "@/i18n/client/Link";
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

export function CircleTile({ item, onUnfollow }: CircleEntryProps) {
  const { author } = item;
  const { card } = useWriter(author.slug);
  return (
    <article className="group/writer grid grid-cols-[minmax(0,1fr)] content-start gap-2.5">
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
      <WriterMeta card={card ?? fallbackCard(item)} className="text-[0.8125rem]" />
      {card && card.covers.length > 0 && <CoverStrip covers={card.covers.slice(0, 3)} size="sm" />}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <FollowToggle name={author.name} following onToggle={() => onUnfollow(author.slug)} />
        <ViewAuthor slug={author.slug} name={author.name} compact />
      </div>
    </article>
  );
}
