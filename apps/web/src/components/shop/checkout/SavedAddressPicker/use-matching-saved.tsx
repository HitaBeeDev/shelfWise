"use client";

import { type Address, sameAddress, type SavedAddress } from "@shelfwise/shared";
import { useFormContext, useWatch } from "react-hook-form";

/** The saved address the fields at `prefix` match (as `sameAddress` sees it), if any. */
export function useMatchingSaved(prefix: string, addresses: SavedAddress[]) {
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
