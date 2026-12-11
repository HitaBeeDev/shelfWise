import { cn } from "@/lib/utils";

import { quiet } from "../stacked-pager/quiet";
import type { State } from "../stacked-pager/stacked-pager.types";
import type { IndexEntry } from "./CollectionIndex.types";
import { CollectionShelfBook } from "./CollectionShelfBook";

export function CollectionShelf({ collection, state }: { collection: IndexEntry; state: State }) {
  return (
    <ul
      data-col-art=""
      data-state={state}
      {...quiet(state)}
      className={cn(
        "col-start-1 row-start-1 flex min-w-0 [scrollbar-width:none] items-end gap-[clamp(0.75rem,1.6vw,1.5rem)] overflow-x-auto pb-1 lg:justify-end lg:overflow-visible [&::-webkit-scrollbar]:hidden",
        state === "off" && "invisible",
      )}
    >
      {collection.books.map((book, k) => (
        <CollectionShelfBook key={book.id} book={book} position={k} />
      ))}
    </ul>
  );
}
