"use client";

import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";

import type { WriterCard } from "../data/writer.types";
import { useCircle } from "../use-circle";
import { useWriter } from "../use-writer";
import { FollowToggle } from "../writer/FollowToggle";
import { PhotoCredit } from "../writer/PhotoCredit";
import { Portrait } from "../writer/Portrait";
import { ViewAuthor } from "../writer/ViewAuthor";
import { WriterMeta } from "../writer/WriterMeta";

export function WriterRow({
  slug,
  name,
  initial,
  index,
}: {
  slug: string;
  name: string;
  initial?: WriterCard;
  index: number;
}) {
  const circle = useCircle();
  const { card } = useWriter(slug, initial);
  const following = circle.follows(slug);

  return (
    <li
      data-wl-in=""
      style={{ animationDelay: `${Math.min(index, 5) * 40}ms` }}
      className="group/writer grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b border-line py-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]"
    >
      <Portrait name={name} photo={card?.photo ?? null} sizes="56px" />
      <div className="grid min-w-0 gap-0.5">
        <Link
          href={routes.author(slug)}
          className="truncate font-editorial text-[1.375rem] leading-tight text-ink italic underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {name}
        </Link>
        <WriterMeta card={card} className="truncate text-[0.8125rem]" />
        {card?.photo && <PhotoCredit photo={card.photo} className="truncate" />}
      </div>
      <div className="col-start-2 flex items-center gap-2 sm:col-start-auto">
        <FollowToggle
          name={name}
          following={following}
          onToggle={(on) => circle.setFollowing(card ?? { slug, name }, on)}
        />
        <ViewAuthor slug={slug} name={name} compact />
      </div>
    </li>
  );
}
