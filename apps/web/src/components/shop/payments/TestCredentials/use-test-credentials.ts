"use client";

import { DEMO_TEST_CARDS, DEMO_TEST_IBANS } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { TestCredential } from "./TestCredentials.types";

/**
 * From the shared lists the demo provider checks, so they always work. One source for every
 * place the demo shows them.
 */
export function useTestCredentials(): TestCredential[] {
  const t = useT();
  const visa = DEMO_TEST_CARDS.find((c) => c.number.startsWith("4242"));
  const mastercard = DEMO_TEST_CARDS.find((c) => c.number.startsWith("5555"));
  const iban = DEMO_TEST_IBANS.find((i) => i.succeeds);
  return [
    ...(visa
      ? [{ id: "visa" as const, label: t("methods.try.visa"), value: visa.number, mono: true }]
      : []),
    ...(mastercard
      ? [
          {
            id: "mastercard" as const,
            label: t("methods.try.mastercard"),
            value: mastercard.number,
            mono: true,
          },
        ]
      : []),
    { id: "name", label: t("methods.try.name"), value: t("methods.try.nameValue"), mono: false },
    {
      id: "expiry",
      label: t("methods.try.expiry"),
      value: "12/34",
      mono: true,
      hint: t("methods.try.expiryHint"),
    },
    {
      id: "cvc",
      label: t("methods.try.cvc"),
      value: "123",
      mono: true,
      hint: t("methods.try.cvcHint"),
    },
    ...(iban
      ? [{ id: "iban" as const, label: t("methods.try.iban"), value: iban.iban, mono: true }]
      : []),
  ];
}
