"use client";

import { withdrawalSummary } from "@/content/withdrawal/withdrawal-summary";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";

export function WithdrawalSummary() {
  const t = useT();
  const lang = useLang();
  return (
    <section
      aria-labelledby="withdrawal-heading"
      className="grid gap-1.5 border-l border-ink/30 pl-4 text-sm"
    >
      <h3 id="withdrawal-heading" className="font-medium text-ink">
        {t("form.withdrawal")}
      </h3>
      {withdrawalSummary(lang).map((line) => (
        <p key={line} className="text-pretty text-ink-muted">
          {line}
        </p>
      ))}
    </section>
  );
}
