"use client";

import type { PaymentMethod } from "@shelfwise/shared";
import { useState } from "react";

import { useUser } from "@/components/providers/auth/use-user";

import { type CardFormValues, cardPayment } from "../demo-payment/card-payment";
import type { FieldErrors } from "../demo-payment/demo-payment.types";
import { type SepaFormValues, sepaPayment } from "../demo-payment/sepa-payment";
import type { Choice, DemoPaymentProps } from "./DemoPayment.types";
import { usePaymentSend } from "./use-payment-send";
import { useSavedPaymentMethods } from "./use-saved-payment-methods";

export function useDemoPayment(props: DemoPaymentProps) {
  const { user } = useUser();
  const savedMethods = useSavedPaymentMethods();
  const [choice, setChoice] = useState<Choice | null>(null);
  const selected: Choice = choice ?? (savedMethods[0] ? `saved:${savedMethods[0].id}` : "card");
  const [card, setCard] = useState<CardFormValues>({
    number: "",
    expiry: "",
    cvc: "",
    holder: props.holderName,
  });
  const [sepa, setSepa] = useState<SepaFormValues>({
    iban: "",
    holder: props.holderName,
    mandateAccepted: false,
  });
  const [save, setSave] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dialog, setDialog] = useState<"provider" | "wallet" | null>(null);
  const sending = usePaymentSend(props);
  const { send } = sending;

  const pay = () => {
    setErrors({});
    if (props.amountCents === 0) return void send({ method: "gift_card" });
    if (selected.startsWith("saved:")) {
      return void send({ method: "saved", savedMethodId: selected.slice("saved:".length) });
    }
    switch (selected as PaymentMethod) {
      case "card": {
        const result = cardPayment(card, save && Boolean(user));
        return "errors" in result ? setErrors(result.errors) : void send(result.payment);
      }
      case "sepa_debit": {
        const result = sepaPayment(sepa, save && Boolean(user));
        return "errors" in result ? setErrors(result.errors) : void send(result.payment);
      }
      case "paypal":
      case "klarna":
        return setDialog("provider");
      case "apple_pay":
      case "google_pay":
        return setDialog("wallet");
      default:
        return undefined;
    }
  };

  const method = selected.startsWith("saved:") ? null : (selected as PaymentMethod);
  return {
    ...sending,
    savedMethods,
    selected,
    setChoice,
    method,
    card,
    setCard,
    sepa,
    setSepa,
    save,
    setSave,
    canSave: Boolean(user) && (method === "card" || method === "sepa_debit"),
    errors,
    dialog,
    setDialog,
    pay,
  };
}
