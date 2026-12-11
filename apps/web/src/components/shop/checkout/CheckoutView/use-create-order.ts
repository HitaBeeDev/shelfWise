"use client";

import type { Cart, CheckoutInput, CheckoutResponse } from "@shelfwise/shared";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { rememberGuestDetails } from "@/lib/checkout-handoff/remember-guest-details";
import { rememberOrderSnapshot } from "@/lib/checkout-handoff/remember-order-snapshot";

import type { CheckoutCodes } from "../CodesPanel/CodesPanel.types";
import { snapshotItems } from "./snapshot-items";

interface CreateOrderInput {
  cart: Cart;
  codes: CheckoutCodes;
  refetchCart: () => void;
  onCreated: (order: CheckoutResponse, details: CheckoutInput) => void;
}

/**
 * Creates the PENDING order + PaymentIntent. The server takes the books and prices from the
 * cart; nothing about money comes from this page.
 */
export function useCreateOrder({ cart, codes, refetchCart, onCreated }: CreateOrderInput) {
  const { status } = useUser();
  return async (values: CheckoutInput) => {
    let created: CheckoutResponse;
    try {
      created = await endpoint("checkout.create", {
        body: {
          ...values,
          promoCode: codes.promoCode,
          giftCardCodes: codes.giftCardCodes,
          useStoreCredit: codes.useStoreCredit,
        },
      });
    } catch (error) {
      // The stock re-check found a book sold out or short. Re-reading the cart shows
      // what to change.
      if (error instanceof ApiError && error.statusCode === 409) refetchCart();
      throw error;
    }
    rememberOrderSnapshot(created.orderNumber, {
      email: values.email,
      items: snapshotItems(cart),
      totals: created.totals,
      shippingMethod: values.shippingMethod,
    });
    if (status !== "authenticated") {
      // Prefills the "create an account" offer after the purchase.
      rememberGuestDetails(created.orderNumber, {
        email: values.email,
        name: (values.billingAddress ?? values.shippingAddress).fullName,
      });
    }
    onCreated(created, values);
  };
}
