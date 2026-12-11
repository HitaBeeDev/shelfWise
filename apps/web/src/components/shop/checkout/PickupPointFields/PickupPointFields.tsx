"use client";

import {
  DELIVERY_POINT_LABEL,
  type DeliveryPointType,
  demoPickupPoints,
  postalCodeLooksValid,
} from "@shelfwise/shared";
import { useFormContext, useFormState, useWatch } from "react-hook-form";

import { FormField } from "@/components/form/FormField/FormField";
import { PostalCodeHint } from "@/components/form/PostalCodeHint";
import { Input } from "@/components/ui/Input";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import { PickupPointOption } from "./PickupPointOption";

/**
 * Delivery to a DHL Packstation or Postfiliale, a portfolio demo: name,
 * then the points near a postal code (no Postnummer: nothing is really shipped), made up by `demoPickupPoints` and
 * labelled as such. Picking one sets the point and its address line; the API builds the
 * final address from the point.
 */
export function PickupPointFields({ type }: { type: DeliveryPointType }) {
  const { setValue, control, clearErrors } = useFormContext();
  const t = useT();
  const localize = useLocalizeMessage();
  const { errors } = useFormState({ name: "deliveryPoint.number" });
  const [postalCode = "", city = "", chosen = ""] = useWatch({
    control,
    name: ["shippingAddress.postalCode", "shippingAddress.city", "deliveryPoint.number"],
  }) as [string | undefined, string | undefined, string | undefined];
  const ready = postalCodeLooksValid("DE", postalCode) && city.trim() !== "";
  const points = ready ? demoPickupPoints(postalCode, city, type) : [];
  const label = DELIVERY_POINT_LABEL[type];
  const error = (errors.deliveryPoint as { number?: { message?: string } } | undefined)?.number
    ?.message;

  const pick = (number: string) => {
    setValue("deliveryPoint.number", number, { shouldDirty: true });
    setValue("shippingAddress.line1", `${label} ${number}`, { shouldValidate: true });
    clearErrors("deliveryPoint.number");
  };

  return (
    <>
      <FormField name="shippingAddress.fullName" label={t("address.fullName")} required>
        {(field) => <Input autoComplete="shipping name" {...field} />}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <FormField name="shippingAddress.postalCode" label={t("address.postalCode")} required>
          {(field) => <Input autoComplete="shipping postal-code" inputMode="numeric" {...field} />}
        </FormField>
        <FormField name="shippingAddress.city" label={t("address.city")} required>
          {(field) => <Input autoComplete="shipping address-level2" {...field} />}
        </FormField>
      </div>
      <PostalCodeHint prefix="shippingAddress" />

      <fieldset className="grid gap-2" aria-invalid={error ? true : undefined}>
        <legend className="mb-1 text-sm font-medium text-ink">
          {t("pickup.near", { label })}{" "}
          <span className="font-normal text-ink-muted">{t("pickup.demo")}</span>
        </legend>
        {!ready ? (
          <p className="text-sm text-ink-muted">{t("pickup.enter")}</p>
        ) : (
          points.map((p) => (
            <PickupPointOption
              key={p.number}
              point={p}
              checked={chosen === p.number}
              onPick={() => pick(p.number)}
            />
          ))
        )}
        {error && <p className="text-sm text-danger">{localize(error)}</p>}
      </fieldset>
    </>
  );
}
