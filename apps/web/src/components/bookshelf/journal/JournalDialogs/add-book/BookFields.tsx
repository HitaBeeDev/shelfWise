"use client";

import { SHELF_AUTHOR_MAX, SHELF_TITLE_MAX } from "@shelfwise/shared";
import { useId } from "react";

import { squareField } from "@/components/account/wishlist/WishlistDialog/WishlistDialog.constants";
import { useT } from "@/i18n/client/use-t";

import { Field } from "../Field";

export function BookFields() {
  const t = useT();
  const ids = { title: useId(), author: useId(), isbn: useId(), pages: useId() };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field id={ids.title} label={t("entry.title")}>
        <input
          id={ids.title}
          name="title"
          required
          maxLength={SHELF_TITLE_MAX}
          data-autofocus=""
          className={squareField}
        />
      </Field>
      <Field id={ids.author} label={t("entry.author")}>
        <input
          id={ids.author}
          name="author"
          required
          maxLength={SHELF_AUTHOR_MAX}
          className={squareField}
        />
      </Field>
      <Field id={ids.isbn} label={t("entry.isbn")}>
        <input id={ids.isbn} name="isbn" inputMode="numeric" className={squareField} />
      </Field>
      <Field id={ids.pages} label={t("entry.pages")}>
        <input id={ids.pages} name="pages" type="number" min={1} className={squareField} />
      </Field>
    </div>
  );
}
