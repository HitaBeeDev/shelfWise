import { BookCover } from "@/components/shop/BookCover/BookCover";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { cn } from "@/lib/utils";

import type { Option } from "./SearchBar.types";

interface BookOptionContentProps {
  option: Extract<Option, { kind: "book" }>;
  position: number;
  editorial: boolean;
}

export function BookOptionContent({ option, position, editorial }: BookOptionContentProps) {
  return (
    <>
      {editorial && (
        <span aria-hidden className="w-5 shrink-0 text-xs font-bold text-ink-muted tabular-nums">
          {String(position + 1).padStart(2, "0")}
        </span>
      )}
      <span className={cn("shrink-0", editorial ? "w-9" : "w-7")}>
        <BookCover
          title={option.label}
          authorNames={option.detail}
          coverId={option.coverId}
          imageUrl={option.coverUrl}
          genreSlug={option.genreSlug}
          coverSize="M"
          sizes={editorial ? "36px" : "28px"}
        />
      </span>
      <span className="grid min-w-0 flex-1">
        <span
          className={cn(
            "truncate font-semibold text-ink",
            editorial && "text-[0.9375rem] font-black tracking-[-0.01em]",
          )}
        >
          {option.label}
        </span>
        <span className="truncate text-xs text-ink-muted">
          {option.detail}
          {editorial && (
            <>
              <span aria-hidden className="mx-1.5">
                ·
              </span>
              <span className="font-semibold tracking-[0.02em] uppercase">{option.genreName}</span>
            </>
          )}
        </span>
      </span>
      {editorial && (
        <span className="shrink-0 text-sm font-bold tabular-nums">
          {formatCents(option.priceCents)}
        </span>
      )}
    </>
  );
}
