"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

export function ConfirmationHeader({
  problem,
  orderNumber,
}: {
  problem: boolean;
  orderNumber: string;
}) {
  const t = useT();
  return (
    <header className="grid gap-2">
      <p
        className={cn(
          "text-xs font-semibold tracking-[0.2em] uppercase",
          problem ? "text-danger" : "text-success",
        )}
      >
        {t(problem ? "confirm.notCompleted" : "confirm.thankYou")}
      </p>
      <h1 className="font-serif text-4xl tracking-tight">
        {t(problem ? "confirm.wrong" : "confirm.in")}
      </h1>
      <p className="text-ink-muted">
        {t("confirm.number")} <span className="font-mono text-ink select-all">{orderNumber}</span>
      </p>
    </header>
  );
}
