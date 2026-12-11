"use client";

import { useUser } from "@/components/providers/auth/use-user";
import { useT } from "@/i18n/client/use-t";

import { RememberViewingSwitch } from "../RememberViewingSwitch/RememberViewingSwitch";
import { OptInRow } from "./OptInRow";

export function OptIn() {
  const { user } = useUser();
  const t = useT();
  return (
    <OptInRow body={t(user ? "personal.optIn.account" : "personal.optIn.browser")}>
      <RememberViewingSwitch />
    </OptInRow>
  );
}
