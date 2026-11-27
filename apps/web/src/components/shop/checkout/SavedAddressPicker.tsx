"use client";

import { type Address, sameAddress, type SavedAddress } from "@shelfwise/shared";
import { useId } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { Checkbox } from "@/components/ui/Checkbox";
import { Select } from "@/components/ui/Select";
import { useT } from "@/i18n/client";

const FIELDS = ["fullName", "line1", "line2", "postalCode", "city", "country"] as const;

/** "Home · Torstraße 1, 10119 Berlin" for the picker's options. */
const optionText = (a: SavedAddress, defaultMark: string) =>
  `${a.label ? `${a.label} · ` : ""}${a.fullName}, ${a.line1}, ${a.postalCode} ${a.city}${
    a.isDefault ? defaultMark : ""
  }`;

/** Fill the address at `prefix` with this one (validated, so old errors clear). */
export function fillAddress(
  setValue: (name: string, value: unknown, options?: object) => void,
  prefix: string,
  address: Partial<Address>,
) {
  for (const field of FIELDS) {
    setValue(`${prefix}.${field}`, address[field] ?? (field === "country" ? "DE" : ""), {
      shouldValidate: field !== "line2" && address[field] !== undefined,
      shouldDirty: true,
    });
  }
}

/** The saved address the fields at `prefix` match (as `sameAddress` sees it), if any. */
function useMatchingSaved(prefix: string, addresses: SavedAddress[]) {
  const { control } = useFormContext();
  const current = useWatch({ control, name: prefix }) as Partial<Address> | null;
  const complete = Boolean(
    current?.fullName && current.line1 && current.postalCode && current.city,
  );
  const match =
    current && complete
      ? addresses.find((a) =>
          sameAddress(a, { ...current, country: current.country ?? "DE" } as Address),
        )
      : undefined;
  return { current, complete, match };
}

/**
 * ★ Saved addresses at checkout (CHECKLIST 25.7): a select above the address fields at
 * `prefix`. Picking one fills the fields (still editable); "A new address" empties them.
 * It shows the saved address the fields match, if any.
 */
export function SavedAddressPicker({
  prefix,
  addresses,
}: {
  prefix: "shippingAddress" | "billingAddress";
  addresses: SavedAddress[];
}) {
  const id = useId();
  const { setValue } = useFormContext();
  const { current, match } = useMatchingSaved(prefix, addresses);
  const t = useT();
  if (addresses.length === 0) return null;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {t("savedAddress.label")}
      </label>
      <Select
        id={id}
        value={match?.id ?? ""}
        onChange={(e) => {
          const picked = addresses.find((a) => a.id === e.target.value);
          fillAddress(setValue, prefix, picked ?? { country: current?.country ?? "DE" });
        }}
      >
        <option value="">{t("savedAddress.new")}</option>
        {addresses.map((a) => (
          <option key={a.id} value={a.id}>
            {optionText(a, t("savedAddress.default"))}
          </option>
        ))}
      </Select>
    </div>
  );
}

/**
 * Below the fields: "Save this address to my account" (off by default), only while they
 * match no saved address. Checkout saves it once the order is created.
 */
export function SaveAddressOption({
  prefix,
  addresses,
  checked,
  onChange,
}: {
  prefix: "shippingAddress" | "billingAddress";
  addresses: SavedAddress[];
  checked: boolean;
  onChange: (save: boolean) => void;
}) {
  const { match } = useMatchingSaved(prefix, addresses);
  const t = useT();
  if (match) return null;
  return (
    <Checkbox
      checked={checked}
      onChange={(e) => onChange(e.currentTarget.checked)}
      label={t("savedAddress.save")}
      description={t("savedAddress.saveHint")}
    />
  );
}
