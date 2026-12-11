"use client";

import { useState } from "react";

import type { Details } from "./GiftStudio.types";

/** A preset rolls the card's figure; a typed amount (whole euros) just replaces it. */
export function useAmountChoice(set: (key: "amountCents", value: Details["amountCents"]) => void) {
  const [custom, setCustom] = useState("");
  const [rollKey, setRollKey] = useState(0);
  return {
    custom,
    rollKey,
    onPreset: (cents: number) => {
      setCustom("");
      set("amountCents", cents);
      setRollKey((k) => k + 1);
    },
    onCustom: (euros: string) => {
      setCustom(euros);
      if (euros) set("amountCents", Number(euros) * 100);
    },
  };
}
