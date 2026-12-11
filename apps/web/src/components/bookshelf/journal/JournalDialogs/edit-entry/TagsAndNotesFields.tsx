"use client";

import { SHELF_NOTES_MAX, SHELF_TAGS_PER_BOOK, type ShelfEntry } from "@shelfwise/shared";
import { useId } from "react";

import { squareField } from "@/components/account/wishlist/WishlistDialog/WishlistDialog.constants";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Field } from "../Field";

export function TagsAndNotesFields({ entry }: { entry: ShelfEntry }) {
  const t = useT();
  const ids = { tags: useId(), notes: useId() };
  return (
    <>
      <Field
        id={ids.tags}
        label={t("entry.tags")}
        hint={t("entry.tagsHint", { max: SHELF_TAGS_PER_BOOK })}
      >
        <input
          id={ids.tags}
          name="tags"
          defaultValue={entry.tags.join(", ")}
          placeholder={t("entry.tagsPlaceholder")}
          className={squareField}
        />
      </Field>
      <Field id={ids.notes} label={t("entry.notes")}>
        <textarea
          id={ids.notes}
          name="notes"
          rows={3}
          maxLength={SHELF_NOTES_MAX}
          defaultValue={entry.notes ?? ""}
          className={cn(squareField, "h-auto py-2 leading-snug")}
        />
      </Field>
    </>
  );
}
