"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { FollowToggle } from "../writer/FollowToggle";
import { Portrait } from "../writer/Portrait";
import type { CircleEntryProps } from "./circle.types";
import { FollowedSince } from "./FollowedSince";

export function CircleRow({ item, onUnfollow }: CircleEntryProps) {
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
          <FollowedSince at={item.followedAt} />
        </p>
      </div>
      <FollowToggle name={author.name} following onToggle={() => onUnfollow(author.slug)} />
    </article>
  );
}
