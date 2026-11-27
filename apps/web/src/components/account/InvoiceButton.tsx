"use client";

import { buildPath, contract, invoiceNumberFor } from "@shelfwise/shared";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { apiBlob } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

/**
 * ★ "Download invoice (PDF)" (CHECKLIST 25.8): the API renders the Rechnung on request; the
 * file is fetched with the reader's access token and saved under its invoice number.
 */
export function InvoiceButton({ orderNumber }: { orderNumber: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const localize = useLocalizeMessage();

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const blob = await apiBlob(
        buildPath(contract["orders.invoice"].path, { number: orderNumber }),
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Rechnung-${invoiceNumberFor(orderNumber)}.pdf`;
      link.click();
      // Give the browser a moment to start the download before the URL goes.
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("invoice.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-1">
      <Button variant="secondary" size="sm" loading={busy} onClick={() => void download()}>
        {t("invoice.download")}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
