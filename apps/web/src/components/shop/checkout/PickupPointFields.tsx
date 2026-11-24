"use client";

import {
  DELIVERY_POINT_LABEL,
  type DeliveryPointType,
  demoPickupPoints,
  postalCodeLooksValid,
} from "@shelfwise/shared";
import { useFormContext, useFormState, useWatch } from "react-hook-form";

import { FormField } from "@/components/form/FormField";
import { PostalCodeHint } from "@/components/form/PostalCodeHint";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

const distance = (m: number) =>
  m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`;

/**
 * ★ Delivery to a DHL Packstation or Postfiliale (CHECKLIST 25.7), a portfolio demo: name,
 * Postnummer, then the points near a postal code, made up by `demoPickupPoints` and
 * labelled as such. Picking one sets the point and its address line; the API builds the
 * final address from the point.
 */
export function PickupPointFields({ type }: { type: DeliveryPointType }) {
  const { setValue, control, clearErrors } = useFormContext();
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
      <FormField name="shippingAddress.fullName" label="Full name" required>
        {(field) => <Input autoComplete="shipping name" {...field} />}
      </FormField>
      <FormField
        name="deliveryPoint.postNumber"
        label="Postnummer"
        hint="Your DHL customer number (6–10 digits), from the DHL app or your Packstation card."
        required
      >
        {(field) => <Input inputMode="numeric" autoComplete="off" {...field} />}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <FormField name="shippingAddress.postalCode" label="Postal code" required>
          {(field) => <Input autoComplete="shipping postal-code" inputMode="numeric" {...field} />}
        </FormField>
        <FormField name="shippingAddress.city" label="City" required>
          {(field) => <Input autoComplete="shipping address-level2" {...field} />}
        </FormField>
      </div>
      <PostalCodeHint prefix="shippingAddress" />

      <fieldset className="grid gap-2" aria-invalid={error ? true : undefined}>
        <legend className="mb-1 text-sm font-medium text-ink">
          {label} near you{" "}
          <span className="font-normal text-ink-muted">(demo locations, not real DHL data)</span>
        </legend>
        {!ready ? (
          <p className="text-sm text-ink-muted">Enter a German postal code and town to see some.</p>
        ) : (
          points.map((p) => (
            <label
              key={p.number}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-sm border border-line-strong bg-surface px-4 py-3",
                "has-checked:border-ink has-checked:ring-1 has-checked:ring-ink",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              )}
            >
              <input
                type="radio"
                name="pickup-point"
                value={p.number}
                checked={chosen === p.number}
                onChange={() => pick(p.number)}
                className="size-4 accent-accent"
              />
              <span className="grid flex-1">
                <span className="font-medium text-ink">{p.name}</span>
                <span className="text-xs text-ink-muted">
                  {p.street}, {p.postalCode} {p.city}
                </span>
              </span>
              <span className="text-xs text-ink-muted tabular-nums">
                {distance(p.distanceMeters)}
              </span>
            </label>
          ))
        )}
        {error && <p className="text-sm text-danger">{error}</p>}
      </fieldset>
    </>
  );
}
