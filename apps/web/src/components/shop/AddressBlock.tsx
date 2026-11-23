import { type Address, SHIPPING_COUNTRIES } from "@shelfwise/shared";

import { cn } from "@/lib/utils";

/** A postal address, one line per part, the country by name. */
export function AddressBlock({ address, className }: { address: Address; className?: string }) {
  const country =
    SHIPPING_COUNTRIES.find((c) => c.code === address.country)?.name ?? address.country;
  return (
    <address className={cn("not-italic", className)}>
      {address.fullName}
      <br />
      {address.line1}
      {address.line2 && (
        <>
          <br />
          {address.line2}
        </>
      )}
      <br />
      {address.postalCode} {address.city}
      <br />
      {country}
    </address>
  );
}
