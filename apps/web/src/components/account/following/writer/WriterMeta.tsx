"use client";

import { useGenreName } from "@/i18n/client/use-genre-name";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { WriterCard } from "../data/writer.types";

export function WriterMeta({ card, className }: { card: WriterCard | null; className?: string }) {
  const t = useT();
  const genreName = useGenreName();
  if (!card) return <span className={cn("block h-4 w-40 bg-ink/8", className)} />;
  return (
    <p className={cn("text-sm text-ink-muted", className)}>
      {[
        ...card.genres.map((g) => genreName(g.slug, g.name)),
        t(card.bookCount === 1 ? "circle.books.one" : "circle.books.other", {
          count: card.bookCount,
        }),
      ].join(" · ")}
    </p>
  );
}
