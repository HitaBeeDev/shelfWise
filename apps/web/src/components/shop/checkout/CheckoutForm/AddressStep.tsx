"use client";

import type { ReactNode } from "react";

import type { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { useT } from "@/i18n/client/use-t";

import { PickupPointFields } from "../PickupPointFields/PickupPointFields";
import { StepHeading } from "../StepStage/StepHeading";
import { AddressSection } from "./AddressSection";
import type { CheckoutFormApi, DeliveryMode } from "./CheckoutForm.types";
import { DeliveryModePicker } from "./DeliveryModePicker";
import { DeliveryNoteField } from "./DeliveryNoteField";
import { SeparateBillingToggle } from "./SeparateBillingToggle";
import { switchDeliveryMode } from "./switch-delivery-mode";
import type { useAddressSaving } from "./use-address-saving";

interface AddressStepProps {
  form: CheckoutFormApi;
  mode: DeliveryMode;
  separateBilling: boolean;
  addresses: ReturnType<typeof useSavedAddresses>["addresses"];
  saving: ReturnType<typeof useAddressSaving>;
  action: ReactNode;
}

export function AddressStep(props: AddressStepProps) {
  const { form, mode, separateBilling, addresses, saving, action } = props;
  const t = useT();
  return (
    <div className="grid gap-6">
      <StepHeading title={t("step.addressTitle")} lead={t("step.addressLead")} />
      <DeliveryModePicker mode={mode} onChange={(next) => switchDeliveryMode(form, mode, next)} />
      {mode === "HOME" ? (
        <>
          <AddressSection
            prefix="shippingAddress"
            addresses={addresses}
            saveChecked={saving.save.shippingAddress}
            onSaveChange={(v) => saving.setSave((s) => ({ ...s, shippingAddress: v }))}
          />
          <DeliveryNoteField />
        </>
      ) : (
        <PickupPointFields type={mode} />
      )}
      <SeparateBillingToggle form={form} on={separateBilling} />
      {separateBilling && (
        <fieldset className="grid gap-4 border-t border-line pt-5">
          <legend className="float-left mb-1 text-sm font-medium text-ink">
            {t("form.billingAddress")}
          </legend>
          <AddressSection
            prefix="billingAddress"
            addresses={addresses}
            saveChecked={saving.save.billingAddress}
            onSaveChange={(v) => saving.setSave((s) => ({ ...s, billingAddress: v }))}
          />
        </fieldset>
      )}
      <p className="text-xs text-ink-muted">{t("step.fictional")}</p>
      {action}
    </div>
  );
}
