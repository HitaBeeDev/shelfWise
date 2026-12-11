"use client";

import type { SavedAddress, SavedAddressInput } from "@shelfwise/shared";
import { useId } from "react";
import { FormProvider } from "react-hook-form";

import { SQUARE_FIELDS } from "@/components/account/settings/fields";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { AddressFormFields } from "./AddressFormFields";
import { AddressFormFooter } from "./AddressFormFooter";
import { useAddressForm } from "./useAddressForm";

interface AddressFormDialogProps {
  open: boolean;
  initial?: SavedAddress;
  offerDefault: boolean;
  onClose: () => void;
  onSubmit: (body: SavedAddressInput) => Promise<unknown>;
  onSaved: () => void;
}

/**
 * Same fields, autocomplete tokens and validation as checkout's AddressFields. Closes only
 * once the API has saved the address.
 */
export function AddressFormDialog({
  open,
  initial,
  offerDefault,
  onClose,
  onSubmit,
  onSaved,
}: AddressFormDialogProps) {
  const t = useT();
  const formId = useId();
  const { form, submit, saving } = useAddressForm({ initial, onSubmit, onSaved });

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      size="form"
      title={t(initial ? "addresses.edit" : "addresses.add")}
      description={t("addresses.demoNote")}
      footer={<AddressFormFooter formId={formId} saving={saving} onCancel={onClose} />}
    >
      <FormProvider {...form}>
        <form
          id={formId}
          noValidate
          onSubmit={(e) => void submit(e)}
          className={cn("grid gap-3.5 px-6 pt-5 pb-6", SQUARE_FIELDS)}
        >
          <AddressFormFields offerDefault={offerDefault} />
        </form>
      </FormProvider>
    </WishlistDialog>
  );
}
