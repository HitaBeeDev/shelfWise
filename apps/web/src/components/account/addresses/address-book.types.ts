import type { SavedAddress } from "@shelfwise/shared";

import type { useSavedAddresses } from "@/components/account/use-saved-addresses";

export interface AddressFormState {
  key: number;
  open: boolean;
  address?: SavedAddress;
}

export interface RemovingState {
  open: boolean;
  address: SavedAddress | null;
}

export type SavedAddressMutations = Pick<
  ReturnType<typeof useSavedAddresses>,
  "add" | "update" | "remove"
>;
