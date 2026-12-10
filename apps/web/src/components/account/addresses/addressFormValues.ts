import type { SavedAddress, SavedAddressInput } from "@shelfwise/shared";

const EMPTY: SavedAddressInput = {
  label: "",
  fullName: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "DE",
};

export function addressFormValues(address?: SavedAddress): SavedAddressInput {
  if (!address) return EMPTY;
  return {
    label: address.label ?? "",
    fullName: address.fullName,
    line1: address.line1,
    line2: address.line2 ?? "",
    postalCode: address.postalCode,
    city: address.city,
    country: address.country,
  };
}
