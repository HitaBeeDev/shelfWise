"use client";

import { type SavedAddress } from "@shelfwise/shared";

import { Checkbox } from "@/components/ui/Checkbox";
import { useT } from "@/i18n/client/use-t";

import { useMatchingSaved } from "./use-matching-saved";

/**
 * Only while the fields match no saved address. Saved once the order is created.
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
