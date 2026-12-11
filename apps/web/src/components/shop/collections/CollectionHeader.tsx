import type { Collection } from "@shelfwise/shared";

import { T } from "@/i18n/client/T";

interface CollectionHeaderProps {
  collection: Pick<Collection, "kind" | "title" | "description">;
}

export function CollectionHeader({ collection }: CollectionHeaderProps) {
  return (
    <header className="grid max-w-2xl gap-3">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
        <T k={`collection.kind.${collection.kind}`} />
      </p>
      <h1 className="font-serif text-5xl tracking-tight">{collection.title}</h1>
      {collection.description && (
        <p className="text-lg text-pretty text-ink-muted">{collection.description}</p>
      )}
    </header>
  );
}
