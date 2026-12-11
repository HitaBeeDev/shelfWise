"use client";

import { COLLECTION_NOTE_MAX_LENGTH } from "@shelfwise/shared";
import type { UseFormRegisterReturn } from "react-hook-form";

import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { FORMAT_LABEL } from "@/lib/routes";

import { smallButton } from "./books-field.constants";
import type { BookInfo } from "./CollectionForm.types";

interface CollectionBookRowProps {
  position: number;
  last: boolean;
  book: BookInfo | undefined;
  note: UseFormRegisterReturn;
  onMove: (to: number) => void;
  onRemove: () => void;
}

export function CollectionBookRow({
  position: i,
  last,
  book,
  note,
  onMove,
  onRemove,
}: CollectionBookRowProps) {
  const name = book?.title ?? "book";
  return (
    <li className="grid gap-2 rounded-sm border border-line bg-surface p-3 sm:grid-cols-[1.5rem_1fr_1fr_auto] sm:items-center">
      <span className="text-xs text-ink-muted tabular-nums">{i + 1}.</span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-ink">
          {book?.title ?? "Unknown book"}
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
          {book && `${book.authorNames} · ${FORMAT_LABEL[book.format]}`}
          {book && !book.isActive && <Badge variant="warning">Not in the shop</Badge>}
          {book?.isActive && book.stock === 0 && <Badge variant="outline">Sold out</Badge>}
        </span>
      </span>
      <Input
        aria-label={`Why ${book?.title ?? "this book"} (optional)`}
        placeholder="Why this one? (optional)"
        maxLength={COLLECTION_NOTE_MAX_LENGTH}
        {...note}
      />
      <span className="flex gap-1">
        <button
          type="button"
          className={smallButton}
          disabled={i === 0}
          onClick={() => onMove(i - 1)}
          aria-label={`Move ${name} up`}
        >
          ↑
        </button>
        <button
          type="button"
          className={smallButton}
          disabled={last}
          onClick={() => onMove(i + 1)}
          aria-label={`Move ${name} down`}
        >
          ↓
        </button>
        <button
          type="button"
          className={smallButton}
          onClick={onRemove}
          aria-label={`Remove ${name}`}
        >
          Remove
        </button>
      </span>
    </li>
  );
}
