import type { Address } from "@shelfwise/shared";

import type { MessageKey } from "@/i18n/messages/messages.types";

import type { DeliveryMode } from "./CheckoutForm.types";
import { stepsFor } from "./steps-for";

export const EMPTY_ADDRESS: Address = {
  fullName: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "DE",
};

export const PAYMENT_STEP = stepsFor(false, "HOME").length;

export const DELIVERY_MODES: DeliveryMode[] = ["HOME", "PACKSTATION", "POSTFILIALE"];

export const NAV_TITLES: MessageKey[] = [
  "step.nav.contact",
  "step.nav.address",
  "step.nav.delivery",
  "step.nav.review",
  "step.nav.payment",
];

export const CHECKOUT_DEFAULTS = {
  email: "",
  shippingAddress: EMPTY_ADDRESS,
  // Null: bill to the shipping address (the usual case).
  billingAddress: null,
  shippingMethod: "STANDARD",
  // Home delivery; a Packstation or Postfiliale sets this.
  deliveryPoint: null,
  deliveryNote: "",
} as const;
