"use client";

import { useT } from "@/i18n/client/use-t";

import { AuthCard } from "../AuthCard";

export function VerifyingCard() {
  const t = useT();
  return (
    <AuthCard title={t("verify.confirming")}>
      <p role="status" className="flex items-center gap-3 text-sm text-ink-muted">
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
        {t("verify.moment")}
      </p>
    </AuthCard>
  );
}
