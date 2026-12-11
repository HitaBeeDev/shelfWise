"use client";

import { type FieldPath } from "react-hook-form";

import { Values } from "./CheckoutForm.types";

export type AddressKey = "shippingAddress" | "billingAddress";

export const ADDRESS_FIELDS = [
  "fullName",
  "line1",
  "line2",
  "postalCode",
  "city",
  "country",
] as const;

export const addressPaths = (key: AddressKey) =>
  ADDRESS_FIELDS.map((f) => `${key}.${f}`) as FieldPath<Values>[];
