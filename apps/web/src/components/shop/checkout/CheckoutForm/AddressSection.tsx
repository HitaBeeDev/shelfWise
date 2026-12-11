"use client";

import type { useSavedAddresses } from "@/components/account/use-saved-addresses";
import { AddressFields } from "@/components/form/AddressFields";
import { useUser } from "@/components/providers/auth/use-user";

import { SaveAddressOption } from "../SavedAddressPicker/SaveAddressOption";
import { SavedAddressChoice } from "../SavedAddressPicker/SavedAddressChoice";

interface AddressSectionProps {
  prefix: "shippingAddress" | "billingAddress";
  addresses: ReturnType<typeof useSavedAddresses>["addresses"];
  saveChecked: boolean;
  onSaveChange: (checked: boolean) => void;
}

export function AddressSection({
  prefix,
  addresses,
  saveChecked,
  onSaveChange,
}: AddressSectionProps) {
  const { user } = useUser();
  return (
    <SavedAddressChoice prefix={prefix} addresses={addresses}>
      <AddressFields
        prefix={prefix}
        section={prefix === "shippingAddress" ? "shipping" : "billing"}
      />
      {user && (
        <SaveAddressOption
          prefix={prefix}
          addresses={addresses}
          checked={saveChecked}
          onChange={onSaveChange}
        />
      )}
    </SavedAddressChoice>
  );
}
