"use client";

import type { useSavedAddresses } from "@/components/account/use-saved-addresses";

import { AddressStep } from "./AddressStep";
import type {
  CheckoutFormApi,
  CheckoutFormProps,
  DeliveryMode,
  Values,
} from "./CheckoutForm.types";
import { ContactStep } from "./ContactStep";
import { ContinueButton } from "./ContinueButton";
import { PaymentStep } from "./PaymentStep";
import { ReviewStep } from "./ReviewStep";
import { ShippingStep } from "./ShippingStep";
import type { useAddressSaving } from "./use-address-saving";

interface CheckoutStepProps {
  shown: number;
  nextTitle: string;
  form: CheckoutFormApi;
  values: Partial<Values>;
  mode: DeliveryMode;
  separateBilling: boolean;
  addresses: ReturnType<typeof useSavedAddresses>["addresses"];
  saving: ReturnType<typeof useAddressSaving>;
  creating: boolean;
  onEdit: (step: number) => void;
  order: Pick<
    CheckoutFormProps,
    "subtotalCents" | "items" | "totals" | "promoCode" | "payment" | "paymentProvider"
  >;
}

export function CheckoutStep(props: CheckoutStepProps) {
  const { shown, mode, order } = props;
  const action = <ContinueButton nextTitle={props.nextTitle} />;
  if (shown === 0) return <ContactStep action={action} />;
  if (shown === 1) {
    return (
      <AddressStep
        form={props.form}
        mode={mode}
        separateBilling={props.separateBilling}
        addresses={props.addresses}
        saving={props.saving}
        action={action}
      />
    );
  }
  if (shown === 2) {
    return <ShippingStep subtotalCents={order.subtotalCents} mode={mode} action={action} />;
  }
  if (shown === 3) {
    return (
      <ReviewStep
        items={order.items}
        totals={order.totals}
        promoCode={order.promoCode}
        values={props.values}
        mode={mode}
        creating={props.creating}
        onEdit={props.onEdit}
      />
    );
  }
  return <PaymentStep provider={order.paymentProvider} payment={order.payment} />;
}
