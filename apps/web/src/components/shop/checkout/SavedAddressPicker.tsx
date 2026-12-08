"use client";

import { type Address, sameAddress, type SavedAddress } from "@shelfwise/shared";
import { type ReactNode, useId, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { Checkbox } from "@/components/ui/Checkbox";
import { useT } from "@/i18n/client";

import { choiceRow } from "./checkout-styles";

const FIELDS = ["fullName", "line1", "line2", "postalCode", "city", "country"] as const;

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
 * ★ Saved addresses at checkout (CHECKLIST 25.7), as compact rows: each saved address
 * (label, name, street and town, "Default"), then "A new address". Choosing a saved one
 * fills the fields at `prefix` and folds them away; "A new address" empties them and
 * shows them (`children`: the fields and "Save this address"). Typing in the fields keeps
 * them open. Without saved addresses it's just the fields.
 */
export function SavedAddressChoice({
  prefix,
  addresses,
  children,
}: {
  prefix: "shippingAddress" | "billingAddress";
  addresses: SavedAddress[];
  children: ReactNode;
}) {
  const name = useId();
  const { setValue } = useFormContext();
  const { current, match } = useMatchingSaved(prefix, addresses);
  // Null: follow the fields (a saved match folds them); true / false: the reader chose.
  const [manual, setManual] = useState<boolean | null>(null);
  const t = useT();
  if (addresses.length === 0) return <>{children}</>;
  const showFields = manual ?? !match;
  const chosen = showFields ? "new" : (match?.id ?? "new");

  return (
    <div className="grid gap-4">
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm text-ink">{t("savedAddress.label")}</legend>
        {addresses.map((a) => (
          <label key={a.id} className={choiceRow}>
            <input
              type="radio"
              name={name}
              value={a.id}
              checked={chosen === a.id}
              onChange={() => {
                fillAddress(setValue, prefix, a);
                setManual(false);
              }}
            />
            <span className="grid min-w-0 gap-0.5 text-sm">
              <span className="flex flex-wrap items-center gap-x-2">
                <span className="font-medium text-ink">{a.label ?? a.fullName}</span>
                {a.isDefault && (
                  <span className="border border-ink/30 px-1 text-[0.625rem] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                    {t("addresses.default")}
                  </span>
                )}
              </span>
              <span className="text-ink-muted">
                {a.label ? `${a.fullName}, ` : ""}
                {a.line1}, {a.postalCode} {a.city}
              </span>
            </span>
          </label>
        ))}
        <label className={choiceRow}>
          <input
            type="radio"
            name={name}
            value="new"
            checked={chosen === "new"}
            onChange={() => {
              fillAddress(setValue, prefix, { country: current?.country ?? "DE" });
              setManual(true);
            }}
          />
          <span className="text-sm font-medium text-ink">{t("savedAddress.new")}</span>
        </label>
      </fieldset>
      {showFields && (
        // Typing here keeps the fields open even if they come to match a saved address.
        <div className="grid gap-4" onFocusCapture={() => setManual(true)}>
          {children}
        </div>
      )}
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
