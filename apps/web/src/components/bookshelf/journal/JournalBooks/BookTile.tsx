"use client";

import type { ShelfEntry, ShelfStatus } from "@shelfwise/shared";
import { type CSSProperties } from "react";

import { progressPercent } from "@/lib/bookshelf/progress-percent";
import { cn } from "@/lib/utils";

import { Cover } from "./Cover";
import { EditButton } from "./EditButton";
import { Stars } from "./Stars";
import { StatusMenu } from "./StatusMenu";
import { Title } from "./Title";
import { toneOf } from "./tone-of";
import { When } from "./When";

export function BookTile({
  entry,
  roomy,
  onMove,
  onEdit,
}: {
  entry: ShelfEntry;
  roomy: boolean;
  onMove: (status: ShelfStatus | null) => void;
  onEdit: () => void;
}) {
  const tone = toneOf(entry);
  const percent = entry.status === "READING" ? progressPercent(entry) : null;

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/book relative flex h-full flex-col"
    >
      <div
        className={cn(
          "relative w-full bg-(--soft) transition-[background-color] duration-(--motion-hover) ease-page group-focus-within/book:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)] group-hover/book:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)]",
          roomy
            ? "aspect-[5/6] max-h-[clamp(16rem,calc(100dvh-28rem),22rem)]"
            : "aspect-[4/5] max-h-[clamp(13rem,calc(100dvh-30rem),17rem)]",
        )}
      >
        <div className="absolute inset-x-[14%] top-[9%] bottom-[7%]">
          <Cover
            entry={entry}
            sizes={
              roomy
                ? "(min-width: 1024px) 18vw, (min-width: 768px) 26vw, 40vw"
                : "(min-width: 1280px) 160px, (min-width: 640px) 26vw, 40vw"
            }
          />
        </div>
        {percent !== null && (
          // Real progress only: pages read of the edition's pages.
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-[#171714]/10">
            <span className="block h-full bg-[#171714]" style={{ width: `${percent}%` }} />
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 pt-3">
        <h3
          className={cn(
            "line-clamp-2 leading-[1.25] font-semibold text-ink",
            roomy ? "text-base" : "text-[0.9375rem]",
          )}
        >
          <Title entry={entry} />
        </h3>
        <p className="line-clamp-1 text-[0.8125rem] text-ink-muted">{entry.author}</p>
        <p className="text-[0.6875rem] font-medium tracking-[0.03em] text-ink-muted uppercase">
          <When entry={entry} />
          {percent !== null && <span className="tabular-nums"> · {percent}%</span>}
        </p>
        {entry.rating !== null && (
          <p className="text-ink">
            <Stars rating={entry.rating} />
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          <StatusMenu entry={entry} onMove={onMove} tone="plain" />
          <EditButton entry={entry} onEdit={onEdit} tone="plain" />
        </div>
      </div>
    </article>
  );
}
