"use client";

import { type Address, SHIPPING_COUNTRIES } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

export function AddressLine({ address }: { address: Partial<Address> }) {
  const t = useT();
  const country = SHIPPING_COUNTRIES.some((c) => c.code === address.country)
    ? t(`country.${address.country!}`)
    : address.country;
  return (
    <address className="inline not-italic">
      {address.fullName}, {address.line1}
      {address.line2 ? `, ${address.line2}` : ""}, {address.postalCode} {address.city}, {country}
    </address>
  );
}
