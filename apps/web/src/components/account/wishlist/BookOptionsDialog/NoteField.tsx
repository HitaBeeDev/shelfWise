"use client";

import { WISHLIST_NOTE_MAX } from "@shelfwise/shared";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";

import { DialogSection } from "../WishlistDialog/DialogSection";
import { squareField } from "../WishlistDialog/WishlistDialog.constants";
import type { useNoteDraft } from "./use-note-draft";

/** Enter leaves the field, which saves. */
export function NoteField({
  draft,
  disabled,
}: {
  draft: ReturnType<typeof useNoteDraft>;
  disabled: boolean;
}) {
  const t = useT();
  const id = useId();
  return (
    <DialogSection label={<label htmlFor={id}>{t("wishPage.note")}</label>}>
      <input
        id={id}
        value={draft.note}
        maxLength={WISHLIST_NOTE_MAX}
        placeholder={t("wishItem.addNote")}
        disabled={disabled}
        onChange={(e) => draft.setNote(e.currentTarget.value)}
        onBlur={draft.save}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className={squareField}
      />
    </DialogSection>
  );
}
