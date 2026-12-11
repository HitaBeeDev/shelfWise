import type { CSSProperties } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { pad2 } from "@/lib/pad2";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { Pick } from "../home-data/home-data.types";
import { ArrowLink } from "../SectionHead/ArrowLink";
import { quiet } from "../stacked-pager/quiet";
import type { State } from "../stacked-pager/stacked-pager.types";

interface ClubPickInfoProps {
  pick: Pick;
  position: number;
  total: number;
  state: State;
  collectionHref: string;
  collectionCount: number;
}

export function ClubPickInfo({
  pick,
  position,
  total,
  state,
  collectionHref,
  collectionCount,
}: ClubPickInfoProps) {
  const { book, note } = pick;
  return (
    <div
      data-club-info=""
      data-state={state}
      {...quiet(state)}
      className={cn(
        "col-start-1 row-start-1 grid content-start gap-5",
        state === "off" && "invisible",
      )}
    >
      <div data-club-item="" style={{ "--k": 0 } as CSSProperties} className="grid gap-1.5">
        <p className="text-xs font-bold tracking-[0.02em] uppercase">
          <T k="home.club.pick" vars={{ n: pad2(position + 1), total: pad2(total) }} />
        </p>
        <p className="line-clamp-2 font-editorial text-[clamp(2rem,1.4rem+1.6vw,3rem)] leading-[0.98] text-balance italic">
          <Link
            href={routes.book(book.slug)}
            className="rounded-xs decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            {book.title}
          </Link>
        </p>
        <p className="font-semibold">{book.authorNames}</p>
      </div>
      <blockquote
        data-club-item=""
        style={{ "--k": 1 } as CSSProperties}
        className="line-clamp-3 max-w-xl border-l-2 border-ink pl-4 text-lg leading-snug text-pretty"
      >
        {note}
      </blockquote>
      <div
        data-club-item=""
        style={{ "--k": 2 } as CSSProperties}
        className="flex flex-wrap items-center gap-x-6 gap-y-4"
      >
        <span className="text-[1.75rem] leading-none font-black tracking-[-0.02em] tabular-nums">
          {formatCents(book.priceCents)}
        </span>
        <QuickAddButton
          book={book}
          withArrow
          className="h-12 min-w-[13rem] rounded-none border-2 border-ink bg-lime px-5 text-[0.8125rem] font-bold tracking-[0.02em] whitespace-nowrap text-ink uppercase hover:border-ink hover:bg-[color-mix(in_srgb,var(--color-lime),black_8%)] focus-visible:outline-ink"
        />
        <ArrowLink href={collectionHref}>
          <T k="home.feature.all" vars={{ count: collectionCount }} />
        </ArrowLink>
      </div>
    </div>
  );
}
