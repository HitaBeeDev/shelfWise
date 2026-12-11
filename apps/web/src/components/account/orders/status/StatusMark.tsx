"use client";

import type { OrderSummary } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { SIMULATED_FULFILMENT, STATUS_TONE } from "../data/status-tone";
import { ToneDot } from "./ToneDot";

/** The colour is never the only signal. */
export function StatusMark({ status }: { status: OrderSummary["status"] }) {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-ink">
      <ToneDot tone={STATUS_TONE[status]} />
      {t(`orderStatus.${status}`)}
      {SIMULATED_FULFILMENT.includes(status) && (
        <span className="text-[0.6875rem] tracking-[0.04em] text-ink-muted uppercase">
          · {t("archive.simulated")}
        </span>
      )}
    </span>
  );
}
