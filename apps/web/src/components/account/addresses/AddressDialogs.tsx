"use client";

import {
  ADDRESS_LABEL_MAX,
  type SavedAddress,
  type SavedAddressInput,
  savedAddressInputSchema,
} from "@shelfwise/shared";
import { useId, useState } from "react";
import { FormProvider } from "react-hook-form";

import { squareButton, WishlistDialog } from "@/components/account/wishlist/WishlistDialog";
import { AddressFields } from "@/components/form/AddressFields";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { AddressBlock } from "@/components/shop/AddressBlock";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client";
import { applyServerErrors, collectPaths, useZodForm } from "@/lib/forms";
import { cn } from "@/lib/utils";

const EMPTY: SavedAddressInput = {
  label: "",
  fullName: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "DE",
};

/**
 * The shared form controls squared off for this dialog only (checkout keeps its own):
 * rectangular fields on neutral borders, an ink checkbox rather than the accent.
 */
const SQUARE_FIELDS = cn(
  "[&_input]:rounded-none [&_input]:bg-transparent [&_select]:rounded-none [&_select]:bg-transparent",
  "[&_input[type=checkbox]]:rounded-none [&_input[type=checkbox]:checked]:border-ink [&_input[type=checkbox]:checked]:bg-ink",
  "[&_input[type=checkbox]~svg]:text-paper",
);

/**
 * ★ Add or edit an address, in the collection's compact dialog (WishlistDialog: in 240ms
 * with 8px, out as a 150ms fade). The same fields and validation as before: an optional
 * label, the address (AddressFields, with its autocomplete tokens and country list) and,
 * when adding beside others, "Make this my default". Server errors land on their fields;
 * the dialog closes only once the API has saved the address.
 */
export function AddressFormDialog({
  open,
  initial,
  offerDefault,
  onClose,
  onSubmit,
  onSaved,
}: {
  open: boolean;
  /** The address being edited; none when adding. */
  initial?: SavedAddress;
  offerDefault: boolean;
  onClose: () => void;
  onSubmit: (body: SavedAddressInput) => Promise<unknown>;
  onSaved: () => void;
}) {
  const t = useT();
  const formId = useId();
  const form = useZodForm(savedAddressInputSchema, {
    defaultValues: initial
      ? {
          label: initial.label ?? "",
          fullName: initial.fullName,
          line1: initial.line1,
          line2: initial.line2 ?? "",
          postalCode: initial.postalCode,
          city: initial.city,
          country: initial.country,
        }
      : EMPTY,
  });
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      onSaved();
    } catch (error) {
      applyServerErrors(error, form.setError, collectPaths(form.getValues()));
    }
  });
  const saving = form.formState.isSubmitting;

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t(initial ? "addresses.edit" : "addresses.add")}
      description={t("addresses.demoNote")}
      footer={
        <>
          <button type="button" onClick={onClose} className={squareButton("quiet")}>
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saving}
            aria-busy={saving || undefined}
            className={squareButton("ink")}
          >
            {saving ? t("addresses.saving") : t("addresses.save")}
          </button>
        </>
      }
    >
      <FormProvider {...form}>
        <form
          id={formId}
          noValidate
          onSubmit={(e) => void submit(e)}
          className={cn("grid gap-3.5 px-6 py-5", SQUARE_FIELDS)}
        >
          <FormField name="label" label={t("addresses.label")} hint={t("addresses.labelHint")}>
            {(field) => (
              <Input
                data-autofocus=""
                maxLength={ADDRESS_LABEL_MAX}
                autoComplete="off"
                {...field}
              />
            )}
          </FormField>
          <AddressFields />
          {offerDefault && (
            <Checkbox {...form.register("isDefault")} label={t("addresses.makeMyDefault")} />
          )}
          <FormRootError />
        </form>
      </FormProvider>
    </WishlistDialog>
  );
}

/**
 * ★ "Remove this address?": a compact confirmation naming the address. Removing the
 * default says what happens next (the API hands the default to the newest remaining
 * one). Nothing changes until the API confirms; a refusal keeps the dialog open with
 * the reason.
 */
export function RemoveAddressDialog({
  open,
  address,
  othersRemain,
  onClose,
  onConfirm,
}: {
  open: boolean;
  address: SavedAddress | null;
  othersRemain: boolean;
  onClose: () => void;
  onConfirm: () => Promise<unknown>;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const confirm = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t("addresses.removeTitle")}
      description={
        address?.isDefault && othersRemain ? t("addresses.removeDefaultHint") : undefined
      }
      footer={
        <>
          <button
            type="button"
            data-autofocus=""
            onClick={onClose}
            className={squareButton("quiet")}
          >
            {t("orderActions.keepIt")}
          </button>
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={busy}
            aria-busy={busy || undefined}
            className={cn(
              squareButton(),
              "border-danger text-danger hover:bg-danger hover:text-paper",
            )}
          >
            {busy ? t("addresses.removing") : t("common.remove")}
          </button>
        </>
      }
    >
      {address && (
        <div className="grid gap-2 px-6 py-4 text-sm">
          <p className="font-medium">{address.label ?? t("addresses.address")}</p>
          <AddressBlock address={address} className="leading-relaxed text-ink-muted" />
          {failed && (
            <p role="alert" className="font-medium text-danger">
              {t("addresses.deleteFailed")}
            </p>
          )}
        </div>
      )}
    </WishlistDialog>
  );
}
