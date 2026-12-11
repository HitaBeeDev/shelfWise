"use client";

import type { ShelfEntry, ShelfStatus } from "@shelfwise/shared";
import { type CSSProperties } from "react";

import { useT } from "@/i18n/client/use-t";
import { pad2 } from "@/lib/pad2";

import { Cover } from "./Cover";
import { EditButton } from "./EditButton";
import { PageProgress } from "./PageProgress";
import { Stars } from "./Stars";
import { StatusMenu } from "./StatusMenu";
import { Title } from "./Title";
import { toneOf } from "./tone-of";
import { When } from "./When";

export function BookFeature({
  entry,
  n,
  onMove,
  onEdit,
  onTag,
}: {
  entry: ShelfEntry;
  n: number;
  onMove: (status: ShelfStatus | null) => void;
  onEdit: () => void;
  onTag: (tag: string) => void;
}) {
  const t = useT();
  const tone = toneOf(entry);

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/book relative grid h-full grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] gap-5 bg-(--soft) p-4 text-[#171714] sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-7 sm:p-6"
    >
      <div className="relative aspect-[2/3] self-start">
        <Cover entry={entry} sizes="(min-width: 640px) 176px, 136px" />
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <p className="pt-2 text-[0.6875rem] font-semibold tracking-[0.08em] uppercase opacity-75">
            {pad2(n)} <span aria-hidden>/</span> <When entry={entry} />
          </p>
        </div>
        <h3 className="mt-2 line-clamp-3 font-editorial text-[clamp(1.5rem,1.15rem+1vw,2.125rem)] leading-[1.02] [overflow-wrap:anywhere] italic">
          <Title entry={entry} />
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm opacity-80">{entry.author}</p>
        {entry.rating !== null && (
          <p className="mt-2">
            <Stars rating={entry.rating} />
          </p>
        )}
        {entry.notes && (
          <p className="mt-2 line-clamp-3 font-editorial text-base leading-snug italic">
            “{entry.notes}”
          </p>
        )}
        {entry.tags.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1" aria-label={t("entry.tags")}>
            {entry.tags.map((tag) => (
              <li key={tag}>
                <button
                  type="button"
                  onClick={() => onTag(tag)}
                  className="text-xs underline-offset-2 opacity-75 hover:underline hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]"
                >
                  #{tag}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto grid gap-3 pt-5">
          {entry.status === "READING" && <PageProgress entry={entry} />}
          <div className="flex flex-wrap items-center gap-2">
            <StatusMenu entry={entry} onMove={onMove} tone="field" />
            <EditButton entry={entry} onEdit={onEdit} tone="field" />
          </div>
        </div>
      </div>
    </article>
  );
}
