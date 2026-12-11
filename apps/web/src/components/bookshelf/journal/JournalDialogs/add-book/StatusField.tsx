"use client";

import { SHELF_STATUSES } from "@shelfwise/shared";
import { useId } from "react";

import { useT } from "@/i18n/client/use-t";

import { Chevron } from "../Chevron";
import { Field } from "../Field";
import { SELECT } from "../JournalDialogs.constants";

export function StatusField() {
  const t = useT();
  const id = useId();
  return (
    <Field id={id} label={t("elsewhere.status")}>
      <div className="relative">
        <select id={id} name="status" defaultValue="" className={SELECT}>
          <option value="">{t("shelf.noStatus")}</option>
          {SHELF_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`shelfStatus.${s}`)}
            </option>
          ))}
        </select>
        <Chevron />
      </div>
    </Field>
  );
}
