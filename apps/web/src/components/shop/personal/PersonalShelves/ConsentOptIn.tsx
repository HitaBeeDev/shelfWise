"use client";

import { useT } from "@/i18n/client/use-t";

import { PersonalizationSwitch } from "../PersonalizationSwitch";
import { OptInRow } from "./OptInRow";

export function ConsentOptIn() {
  const t = useT();
  return (
    <OptInRow body={t("personal.consent")}>
      <PersonalizationSwitch />
    </OptInRow>
  );
}
