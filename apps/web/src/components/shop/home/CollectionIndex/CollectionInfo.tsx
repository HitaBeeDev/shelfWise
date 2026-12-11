import type { CSSProperties } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import { cn } from "@/lib/utils";

import { Arrow } from "../Arrow";
import { quiet } from "../stacked-pager/quiet";
import type { State } from "../stacked-pager/stacked-pager.types";
import type { IndexEntry } from "./CollectionIndex.types";

export function CollectionInfo({ collection: c, state }: { collection: IndexEntry; state: State }) {
  return (
    <div
      data-col-info=""
      data-state={state}
      {...quiet(state)}
      className={cn(
        "col-start-1 row-start-1 grid content-start gap-4",
        state === "off" && "invisible",
      )}
    >
      <div data-col-item="" style={{ "--k": 0 } as CSSProperties} className="grid gap-2">
        <p className="text-xs font-bold tracking-[0.02em] text-lime uppercase">
          <T k={`collection.kind.${c.kind}`} />
        </p>
        <h3 className="font-editorial text-[clamp(2.5rem,1.6rem+2.2vw,4.25rem)] leading-[0.92] tracking-[-0.01em] text-balance italic">
          {c.title}
        </h3>
      </div>
      {c.description && (
        <p
          data-col-item=""
          style={{ "--k": 1 } as CSSProperties}
          className="max-w-sm text-base leading-snug text-pretty text-paper/80"
        >
          {c.description}
        </p>
      )}
      <div data-col-item="" style={{ "--k": 2 } as CSSProperties} className="pt-1">
        <Link
          href={c.href}
          className="group/go inline-flex h-12 items-center gap-2 border-2 border-lime bg-lime px-5 text-[0.8125rem] font-bold tracking-[0.02em] text-ink uppercase transition-[background-color,border-color,scale] duration-(--motion-fast) ease-page hover:border-[color-mix(in_srgb,var(--color-lime),white_18%)] hover:bg-[color-mix(in_srgb,var(--color-lime),white_18%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:scale-[0.985] active:duration-(--motion-instant)"
        >
          <T k="home.collections.explore" vars={{ count: c.count }} />
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-(--hover-nudge)" />
        </Link>
      </div>
    </div>
  );
}
