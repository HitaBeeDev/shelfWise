"use client";

import type { Order, ReturnReason } from "@shelfwise/shared";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { type Resolution, ResolutionFieldset } from "./ResolutionFieldset";
import { ReturnDescription } from "./ReturnDescription";
import { ReturnItemsFieldset } from "./ReturnItemsFieldset";
import { ReturnPhotos } from "./ReturnPhotos";
import { ReturnReasonFieldset } from "./ReturnReasonFieldset";
import { useReturnSubmit } from "./use-return-submit";

export function ReturnFormFields({ number, items }: { number: string; items: Order["items"] }) {
  const id = useId();
  const t = useT();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason>("WITHDRAWAL");
  const [resolution, setResolution] = useState<Resolution>("REFUND");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const { error, setError, busy, submit } = useReturnSubmit(number);

  return (
    <div className="grid gap-8">
      <ReturnItemsFieldset items={items} quantities={quantities} onChange={setQuantities} />
      <ReturnReasonFieldset name={`${id}-reason`} reason={reason} onChange={setReason} />
      <ReturnDescription id={`${id}-desc`} value={description} onChange={setDescription} />
      <ReturnPhotos id={`${id}-photos`} photos={photos} onChange={setPhotos} onError={setError} />
      <ResolutionFieldset
        name={`${id}-resolution`}
        resolution={resolution}
        onChange={setResolution}
      />
      {error && (
        <p
          role="alert"
          className="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          size="lg"
          loading={busy}
          onClick={() => void submit({ quantities, reason, resolution, description, photos })}
        >
          {t("returnForm.send")}
        </Button>
        <Link
          href={routes.accountOrder(number)}
          className={buttonClasses({ variant: "ghost", size: "lg" })}
        >
          {t("returnForm.back")}
        </Link>
      </div>
    </div>
  );
}
