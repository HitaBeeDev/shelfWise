"use client";

import { WISHLIST_NAME_MAX } from "@shelfwise/shared";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";

import { squareField } from "../WishlistDialog/WishlistDialog.constants";

export function ListNameField({ invalid, onEdit }: { invalid: boolean; onEdit: () => void }) {
  const t = useT();
  const fieldId = useId();
  const errorId = useId();
  return (
    <>
      <label htmlFor={fieldId} className="text-xs font-semibold tracking-[0.06em] uppercase">
        {t("wishList.name")}
      </label>
      <input
        id={fieldId}
        name="name"
        maxLength={WISHLIST_NAME_MAX}
        placeholder={t("wishView.placeholder")}
        autoComplete="off"
        data-autofocus=""
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        onChange={onEdit}
        className={squareField}
      />
      {invalid && (
        <p id={errorId} className="text-sm text-danger">
          {t("wishPage.nameRequired")}
        </p>
      )}
    </>
  );
}
