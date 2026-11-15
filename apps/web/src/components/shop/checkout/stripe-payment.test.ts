import { describe, expect, it } from "vitest";

import { stripeTestKey } from "@/lib/env";

import {
  absoluteReturnUrl,
  billingDetailsFor,
  isMockClientSecret,
  paymentErrorMessage,
  TEST_CARDS,
} from "./stripe-payment";

describe("the Stripe payment step's helpers", () => {
  it("★ accepts only test-mode publishable keys (real money is out of scope)", () => {
    expect(stripeTestKey("pk_test_abc")).toBe("pk_test_abc");
    expect(stripeTestKey("pk_live_abc")).toBeNull();
    expect(stripeTestKey("sk_test_abc")).toBeNull(); // a secret key never belongs here
    expect(stripeTestKey(undefined)).toBeNull();
  });

  it("tells the mock API's client secrets from Stripe's", () => {
    expect(isMockClientSecret("pi_mock_ord_1_secret_mock")).toBe(true);
    expect(isMockClientSecret("pi_3Q9xYz_secret_AbC123")).toBe(false);
  });

  it("★ passes every billing field Stripe needs when the Payment Element hides them", () => {
    const details = billingDetailsFor({
      email: "erika@example.com",
      name: "Erika Mustermann",
      address: {
        fullName: "Erika Mustermann",
        line1: "Musterstraße 1",
        postalCode: "10115",
        city: "Berlin",
        country: "DE",
      },
    });
    expect(details).toEqual({
      name: "Erika Mustermann",
      email: "erika@example.com",
      phone: "",
      address: {
        line1: "Musterstraße 1",
        line2: "",
        postal_code: "10115",
        city: "Berlin",
        state: "",
        country: "DE",
      },
    });
  });

  it("makes the return URL absolute, keeping the order number", () => {
    expect(
      absoluteReturnUrl("/checkout/confirmation?order=SW-2026-000123", "https://shop.example"),
    ).toBe("https://shop.example/checkout/confirmation?order=SW-2026-000123");
  });

  it("shows Stripe's own message for card errors, ours for anything else", () => {
    expect(paymentErrorMessage({ type: "card_error", message: "Your card was declined." })).toBe(
      "Your card was declined.",
    );
    expect(
      paymentErrorMessage({ type: "api_connection_error", message: "socket hang up" }),
    ).toMatch(/Nothing was charged/);
  });

  it("lists the documented test cards", () => {
    expect(TEST_CARDS.map((c) => c.number)).toEqual([
      "4242 4242 4242 4242",
      "4000 0025 0000 3155",
      "4000 0000 0000 9995",
    ]);
  });
});
