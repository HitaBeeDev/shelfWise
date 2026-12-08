"use client";

import {
  ADDRESS_LABEL_MAX,
  type SavedAddress,
  type SavedAddressInput,
  savedAddressInputSchema,
  SHIPPING_COUNTRIES,
} from "@shelfwise/shared";
import { useId, useState } from "react";
import { FormProvider } from "react-hook-form";

import { squareButton, WishlistDialog } from "@/components/account/wishlist/WishlistDialog";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { PostalCodeHint } from "@/components/form/PostalCodeHint";
import { AddressBlock } from "@/components/shop/AddressBlock";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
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
 * The shared form controls restyled for this dialog only (checkout keeps its own):
 * 44px rectangles a shade lighter than the paper, regular-weight labels, and an ink
 * focus (a 2px ink outline just outside an ink border) instead of the blue ring. The
 * checkbox is ink rather than the accent.
 */
const FIELDS = cn(
  "[&_label]:font-normal",
  "[&_input:not([type=checkbox])]:h-11 [&_select]:h-11",
  "[&_input]:rounded-none [&_input]:bg-surface/70 [&_select]:rounded-none [&_select]:bg-surface/70",
  "[&_input:focus-visible]:border-ink [&_select:focus-visible]:border-ink",
  "[&_input:focus-visible]:ring-0 [&_select:focus-visible]:ring-0",
  "[&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-ink",
  "[&_select:focus-visible]:outline-2 [&_select:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-ink",
  "[&_input[aria-invalid=true]]:border-danger [&_input[aria-invalid=true]:focus-visible]:outline-danger",
  "[&_input[type=checkbox]]:rounded-none [&_input[type=checkbox]:checked]:border-ink [&_input[type=checkbox]:checked]:bg-ink",
  "[&_input[type=checkbox]~svg]:text-paper",
);

/**
 * ★ Add or edit an address, in the collection's dialog at its form size (540px, header
 * and footer pinned while the fields scroll on short screens; in 240ms with 8px and
 * 98.5%, out as a 150ms fade). The same fields, autocomplete tokens, country list and
 * validation as checkout's AddressFields, composed for the width: name and label side
 * by side, the street lines full width, postal code and city 35 / 65, the country; one
 * column on phones. Examples live in placeholders, the labels stay. When adding beside
 * others, "Make this my default". Server errors land on their fields; the dialog closes
 * only once the API has saved the address.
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
      size="form"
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
            {saving ? (
              t("addresses.saving")
            ) : (
              <>
                {t("addresses.save")}
                <span aria-hidden>→</span>
              </>
            )}
          </button>
        </>
      }
    >
      <FormProvider {...form}>
        <form
          id={formId}
          noValidate
          onSubmit={(e) => void submit(e)}
          className={cn("grid gap-3.5 px-6 pt-5 pb-6", FIELDS)}
        >
          <div className="grid items-start gap-3.5 sm:grid-cols-2 sm:gap-x-4">
            <FormField name="fullName" label={t("address.fullName")} required>
              {(field) => (
                <Input
                  data-autofocus=""
                  autoComplete="name"
                  placeholder={t("addresses.namePlaceholder")}
                  {...field}
                />
              )}
            </FormField>
            <FormField name="label" label={t("addresses.label")}>
              {(field) => (
                <Input
                  maxLength={ADDRESS_LABEL_MAX}
                  autoComplete="off"
                  placeholder={t("addresses.labelPlaceholder")}
                  {...field}
                />
              )}
            </FormField>
          </div>
          <FormField name="line1" label={t("address.line1")} required>
            {(field) => <Input autoComplete="address-line1" {...field} />}
          </FormField>
          <FormField name="line2" label={t("addresses.line2")}>
            {(field) => (
              <Input
                autoComplete="address-line2"
                placeholder={t("addresses.line2Placeholder")}
                {...field}
              />
            )}
          </FormField>
          <div className="grid items-start gap-3.5 sm:grid-cols-[35fr_65fr] sm:gap-x-4">
            <FormField name="postalCode" label={t("address.postalCode")} required>
              {(field) => <Input autoComplete="postal-code" inputMode="numeric" {...field} />}
            </FormField>
            <FormField name="city" label={t("address.city")} required>
              {(field) => <Input autoComplete="address-level2" {...field} />}
            </FormField>
          </div>
          <PostalCodeHint />
          <FormField name="country" label={t("address.country")} required>
            {(field) => (
              <Select autoComplete="country" {...field}>
                {SHIPPING_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {t(`country.${c.code}`)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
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
