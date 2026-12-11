"use client";

import type { ShelfEntry } from "@shelfwise/shared";
import { useId } from "react";

import { squareField } from "@/components/account/wishlist/WishlistDialog/WishlistDialog.constants";
import { useT } from "@/i18n/client/use-t";

import { Chevron } from "../Chevron";
import { Field } from "../Field";
import { SELECT } from "../JournalDialogs.constants";

export function ReadingFields({ entry }: { entry: ShelfEntry }) {
  const t = useT();
  const ids = { started: useId(), finished: useId(), rating: useId() };
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Field id={ids.started} label={t("entry.startedLabel")}>
        <input
          id={ids.started}
          name="startedOn"
          type="date"
          defaultValue={entry.startedOn ?? ""}
          className={squareField}
        />
      </Field>
      <Field id={ids.finished} label={t("entry.finishedLabel")}>
        <input
          id={ids.finished}
          name="finishedOn"
          type="date"
          defaultValue={entry.finishedOn ?? ""}
          className={squareField}
        />
      </Field>
      <Field id={ids.rating} label={t("entry.rating")}>
        <div className="relative">
          <select
            id={ids.rating}
            name="rating"
            defaultValue={entry.rating ?? ""}
            className={SELECT}
          >
            <option value="">{t("entry.noRating")}</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {"★".repeat(r)} {r}
              </option>
            ))}
          </select>
          <Chevron />
        </div>
      </Field>
    </div>
  );
}
