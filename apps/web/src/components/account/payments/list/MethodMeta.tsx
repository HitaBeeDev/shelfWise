"use client";

import type { SavedPaymentMethod } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

type MethodMetaProps = Pick<SavedPaymentMethod, "type" | "holder" | "expMonth" | "expYear">;

export function MethodMeta({ type, holder, expMonth, expYear }: MethodMetaProps) {
  const t = useT();
  const card = type === "card";
  const validity =
    card && expMonth && expYear
      ? t("methods.expiresOn", { date: `${String(expMonth).padStart(2, "0")}/${expYear}` })
      : t("methods.mandate");

  return (
    <p className="text-sm text-ink-muted">
      {[holder, validity, t(card ? "methods.testCard" : "methods.testAccount")]
        .filter(Boolean)
        .join(" · ")}
    </p>
  );
}
