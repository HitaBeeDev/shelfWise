import { pad2 } from "@/lib/pad2";
import { cn } from "@/lib/utils";

import type { State } from "../stacked-pager/stacked-pager.types";
import type { IndexEntry } from "./CollectionIndex.types";

/** The number, rolled through a fixed mask. */
export function CollectionNumbers({
  collections,
  stateOf,
}: {
  collections: IndexEntry[];
  stateOf: (i: number) => State;
}) {
  return (
    <div
      data-scroll="mask"
      aria-hidden
      className="relative grid h-[clamp(3rem,2.2rem+1.6vw,4rem)] overflow-hidden"
    >
      <span className="relative grid">
        {collections.map((c, i) => {
          const state = stateOf(i);
          return (
            <span
              key={c.slug}
              data-col-num=""
              data-state={state}
              className={cn(
                "col-start-1 row-start-1 text-[clamp(3rem,2.2rem+1.6vw,4rem)] leading-none font-black tracking-[-0.05em] text-lime tabular-nums",
                state === "off" && "invisible",
              )}
            >
              {pad2(i + 1)}
            </span>
          );
        })}
      </span>
    </div>
  );
}
