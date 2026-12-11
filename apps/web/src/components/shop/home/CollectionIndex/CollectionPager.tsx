"use client";

import { useT } from "@/i18n/client/use-t";
import { pad2 } from "@/lib/pad2";
import { cn } from "@/lib/utils";

import { Arrow } from "../Arrow";
import type { useStackedPager } from "../stacked-pager/use-stacked-pager";
import type { IndexEntry } from "./CollectionIndex.types";

interface CollectionPagerProps {
  collections: IndexEntry[];
  pager: ReturnType<typeof useStackedPager>;
}

export function CollectionPager({ collections, pager }: CollectionPagerProps) {
  const t = useT();
  const { index, go } = pager;
  return (
    <div
      role="group"
      aria-label={t("home.collections.label")}
      onKeyDown={pager.onKeyDown}
      className="flex items-center gap-4 border-t border-paper/25 pt-4"
    >
      <span aria-hidden className="text-sm font-black whitespace-nowrap tabular-nums">
        {pad2(index + 1)}
        <span className="opacity-60"> / {pad2(collections.length)}</span>
      </span>
      <span className="flex flex-1 items-center gap-1.5">
        {collections.map((c, i) => (
          <button
            key={c.slug}
            type="button"
            aria-label={t("home.collections.goto", { n: i + 1, title: c.title })}
            aria-current={i === index ? "true" : undefined}
            onClick={() => go(i, i > index ? "next" : "prev")}
            className="group/mark grid h-6 w-6 place-items-center focus-visible:outline-2 focus-visible:outline-lime"
          >
            <span
              className={cn(
                "h-1 w-full bg-current transition-[opacity,background-color] duration-[220ms] ease-page",
                i === index ? "bg-lime opacity-100" : "opacity-30 group-hover/mark:opacity-60",
              )}
            />
          </button>
        ))}
      </span>
      <span className="flex gap-2">
        {(["prev", "next"] as const).map((d) => (
          <button
            key={d}
            type="button"
            aria-label={t(d === "prev" ? "home.collections.prev" : "home.collections.next")}
            onClick={() => go(index + (d === "prev" ? -1 : 1), d)}
            className="group/step grid size-10 place-items-center rounded-full border-2 border-paper transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <Arrow
              direction={d === "prev" ? "left" : "right"}
              className={cn(
                "size-4 transition-[translate] duration-(--motion-fast) ease-page",
                d === "prev"
                  ? "group-hover/step:-translate-x-[3px]"
                  : "group-hover/step:translate-x-[3px]",
              )}
            />
          </button>
        ))}
      </span>
    </div>
  );
}
