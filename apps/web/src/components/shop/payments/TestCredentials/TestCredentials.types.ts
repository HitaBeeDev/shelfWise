"use client";

export interface TestCredential {
  id: "visa" | "mastercard" | "name" | "expiry" | "cvc" | "iban";
  label: string;
  value: string;
  mono: boolean;
  hint?: string;
}
