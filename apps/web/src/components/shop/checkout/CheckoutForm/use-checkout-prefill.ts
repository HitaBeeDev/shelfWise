"use client";

import { useEffect, useRef } from "react";

import type { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { useUser } from "@/components/providers/auth/use-user";

import { fillAddress } from "../SavedAddressPicker/fill-address";
import type { CheckoutFormApi } from "./CheckoutForm.types";

export function useCheckoutPrefill(
  form: CheckoutFormApi,
  saved: ReturnType<typeof useSavedAddresses>["addresses"],
) {
  const { user } = useUser();
  const prefilled = useRef(false);

  // Signed-in readers don't type their email or name again.
  useEffect(() => {
    if (!user) return;
    if (!form.getValues("email")) form.setValue("email", user.email);
    if (!form.getValues("shippingAddress.fullName")) {
      form.setValue("shippingAddress.fullName", user.name);
    }
  }, [user, form]);

  // The default saved address fills an empty shipping address once, when it's known.
  useEffect(() => {
    if (prefilled.current || saved.length === 0) return;
    prefilled.current = true;
    const fallback = saved.find((a) => a.isDefault) ?? saved[0];
    if (fallback && !form.getValues("shippingAddress.line1")) {
      fillAddress(form.setValue as never, "shippingAddress", fallback);
    }
  }, [saved, form]);
}
