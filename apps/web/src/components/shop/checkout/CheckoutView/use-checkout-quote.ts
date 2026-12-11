"use client";

import type { Cart, ShippingMethod } from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { paymentKeys } from "@/lib/query-keys/account-keys";

import { NO_CODES } from "../CodesPanel/CodesPanel.constants";
import type { CheckoutCodes } from "../CodesPanel/CodesPanel.types";
import { hasCodes } from "../CodesPanel/has-codes";

/** Promo code, gift cards, store credit: priced by the server's quote. */
export function useCheckoutQuote(cart: Cart | null) {
  const [method, setMethod] = useState<ShippingMethod>("STANDARD");
  const [codes, setCodes] = useState<CheckoutCodes>(NO_CODES);
  const quoteInput = { shippingMethod: method, ...codes };
  const quote = useQuery({
    queryKey: paymentKeys.quote({ ...quoteInput, subtotal: cart?.subtotalCents }),
    queryFn: ({ signal }) => endpoint("checkout.quote", { body: quoteInput, signal }),
    enabled: hasCodes(codes) && Boolean(cart?.items.length),
    placeholderData: keepPreviousData,
  });
  const priced = hasCodes(codes) ? quote.data : undefined;
  return {
    method,
    setMethod,
    codes,
    setCodes,
    quote,
    priced,
    // Re-pricing a code: the last confirmed totals, dimmed, never a guess.
    updating: hasCodes(codes) && quote.isFetching,
  };
}
