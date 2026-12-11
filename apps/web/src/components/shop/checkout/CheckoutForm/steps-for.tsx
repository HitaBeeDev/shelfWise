"use client";

import { type FieldPath } from "react-hook-form";

import type { MessageKey } from "@/i18n/messages/messages.types";

import { addressPaths } from "./address-paths";
import { DeliveryMode, Values } from "./CheckoutForm.types";

/**
 * The steps; the address step checks what's shown: the home address and its note, or a
 * pickup point, plus the billing address when separate. The review step
 * (withdrawal information, "Buy now") creates the order; payment comes after it.
 */
export const stepsFor = (
  separateBilling: boolean,
  mode: DeliveryMode,
): { title: MessageKey; fields: FieldPath<Values>[] }[] => [
  { title: "step.email", fields: ["email"] },
  {
    title: "step.addresses",
    fields: [
      ...(mode === "HOME"
        ? [...addressPaths("shippingAddress"), "deliveryNote" as const]
        : ([
            "shippingAddress.fullName",
            "shippingAddress.postalCode",
            "shippingAddress.city",
            "deliveryPoint.number",
          ] as FieldPath<Values>[])),
      ...(separateBilling ? addressPaths("billingAddress") : []),
    ],
  },
  { title: "step.shippingMethod", fields: ["shippingMethod"] },
  { title: "step.review", fields: [] },
];
