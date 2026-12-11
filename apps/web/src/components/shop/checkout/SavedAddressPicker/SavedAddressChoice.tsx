"use client";

import { type SavedAddress } from "@shelfwise/shared";
import { type ReactNode, useId, useState } from "react";
import { useFormContext } from "react-hook-form";

import { useT } from "@/i18n/client/use-t";

import { choiceRow } from "../checkout-styles";
import { fillAddress } from "./fill-address";
import { useMatchingSaved } from "./use-matching-saved";

/**
 * Choosing a saved address fills the fields and folds them away; typing in them keeps them
 * open.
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
