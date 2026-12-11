"use client";

import { useState } from "react";

import type { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import type { Values } from "./CheckoutForm.types";

/** Which checkout addresses the reader ticked "save to my account" for, and saving them. */
export function useAddressSaving(book: ReturnType<typeof useSavedAddresses>) {
  const t = useT();
  const localize = useLocalizeMessage();
  const toast = useToast();
  const [save, setSave] = useState({ shippingAddress: false, billingAddress: false });

  const saveAddresses = (parsed: Values) => {
    const keep = [
      save.shippingAddress && parsed.shippingAddress,
      save.billingAddress && parsed.billingAddress,
    ].filter((a): a is NonNullable<Values["shippingAddress"]> => Boolean(a));
    for (const address of keep) {
      book.add.mutate(address, {
        onError: (error) =>
          toast({
            title: t("form.saveAddressFailed"),
            description: error instanceof Error ? localize(error.message) : undefined,
            variant: "error",
          }),
      });
    }
    setSave({ shippingAddress: false, billingAddress: false });
  };

  return { save, setSave, saveAddresses };
}
