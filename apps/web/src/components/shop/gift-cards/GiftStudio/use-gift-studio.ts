"use client";

import { berlinDate, type GiftCardPurchaseResponse } from "@shelfwise/shared";
import { type FormEvent, useState } from "react";

import { useUser } from "@/components/providers/auth/use-user";

import { STAGE_FIELDS } from "./gift-studio.constants";
import type { Details, Stage } from "./GiftStudio.types";
import { useGiftDetails } from "./use-gift-details";

export type BoughtCard = NonNullable<GiftCardPurchaseResponse["card"]>;

interface StepState {
  stage: Stage;
  setStage: (stage: Stage) => void;
  rememberCardPlace: () => void;
  markMoved: () => void;
}

export function useGiftStudio(
  uid: string,
  { stage, setStage, rememberCardPlace, markMoved }: StepState,
) {
  const { user } = useUser();
  const today = berlinDate(new Date());
  const fieldId = (key: keyof Details) => `${uid}-${key}`;
  const form = useGiftDetails(
    {
      amountCents: 2500,
      recipientName: "",
      recipientEmail: "",
      senderName: user?.name ?? "",
      purchaserEmail: user?.email ?? "",
      message: "",
      deliverOn: today,
      design: "classic",
    },
    fieldId,
  );
  const [when, setWhen] = useState<"now" | "later">("now");
  const [paying, setPaying] = useState(false);
  const [bought, setBought] = useState<BoughtCard | null>(null);

  /** The steps before it must be complete. */
  const goTo = (next: Stage) => {
    if (next === stage || paying) return;
    for (let s = stage; s < next; s++) {
      if (!form.check(STAGE_FIELDS[s])) {
        if (s !== stage) setStage(s);
        return;
      }
    }
    if (next < stage) form.setErrors({});
    rememberCardPlace();
    markMoved();
    setStage(next);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (stage < 3) return goTo((stage + 1) as Stage);
    if (!form.checkAll()) return;
    setPaying(true);
    requestAnimationFrame(() =>
      document.getElementById(`${uid}-pay`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const restart = () => {
    setBought(null);
    setPaying(false);
    form.setDetails((x) => ({
      ...x,
      recipientName: "",
      recipientEmail: "",
      message: "",
      deliverOn: today,
    }));
    setWhen("now");
    setStage(1);
  };

  return {
    ...form,
    today,
    fieldId,
    stage,
    when,
    setWhen,
    paying,
    setPaying,
    bought,
    setBought,
    goTo,
    submit,
    restart,
  };
}
