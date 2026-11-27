"use client";

import type { PersonalBook } from "@shelfwise/shared";
import { useState } from "react";

import { BookCard } from "@/components/shop/BookCard";
import { useLang, useRich, useT } from "@/i18n/client";

import { reasonLabel } from "./personal-labels";
import { useDismissals } from "./use-dismissals";

/**
 * A book on a personal shelf, with its reason and, on recommendation shelves, "Not
 * interested" (CHECKLIST 25.2). Hiding swaps the card for an inline note with Undo, in
 * the same spot, so nothing jumps; the book is gone on the next visit.
 */
export function SuggestionCard({
  item: { book, reason },
  dismissible,
}: {
  item: PersonalBook;
  dismissible: boolean;
}) {
  const { dismiss, undo } = useDismissals();
  const [hidden, setHidden] = useState(false);
  const lang = useLang();
  const t = useT();
  const rich = useRich();
  const label = reasonLabel(reason, lang);

  if (hidden) {
    return (
      <div
        role="status"
        className="grid h-full content-center justify-items-start gap-2 rounded-md border border-dashed border-line p-4 text-sm text-ink-muted"
      >
        <p>
          {rich(
            "personal.hidden",
            { b: <span className="font-medium text-ink" /> },
            { title: book.title },
          )}
        </p>
        <button
          type="button"
          disabled={undo.isPending}
          onClick={() => undo.mutate(book.id, { onSuccess: () => setHidden(false) })}
          className="font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {t("common.undo")}
        </button>
      </div>
    );
  }

  return (
    <BookCard book={book}>
      {label && <p className="text-xs text-ink-muted">{label}</p>}
      {dismissible && (
        <button
          type="button"
          disabled={dismiss.isPending}
          onClick={() => dismiss.mutate(book.id, { onSuccess: () => setHidden(true) })}
          aria-label={t("personal.notInterestedIn", { title: book.title })}
          className="relative z-10 justify-self-start text-xs text-ink-muted underline-offset-2 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {t("personal.notInterested")}
        </button>
      )}
    </BookCard>
  );
}
