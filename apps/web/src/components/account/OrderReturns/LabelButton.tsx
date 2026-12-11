"use client";

import { buildPath, contract, type OrderReturn } from "@shelfwise/shared";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";
import { apiBlob } from "@/lib/api/api-blob";

export function LabelButton({ orderNumber, ret }: { orderNumber: string; ret: OrderReturn }) {
  const [busy, setBusy] = useState(false);
  const t = useT();
  return (
    <div className="grid gap-1">
      <p className="text-xs text-ink-muted">{t("returns.labelHint")}</p>
      <Button
        variant="secondary"
        size="sm"
        loading={busy}
        className="justify-self-start"
        onClick={() => void download()}
      >
        {t("returns.download")}
      </Button>
    </div>
  );

  async function download() {
    setBusy(true);
    try {
      const blob = await apiBlob(
        buildPath(contract["orders.returnLabel"].path, { number: orderNumber, id: ret.id }),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Retourenschein-${ret.number}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } finally {
      setBusy(false);
    }
  }
}
