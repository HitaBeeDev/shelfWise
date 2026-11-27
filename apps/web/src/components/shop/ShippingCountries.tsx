"use client";

import { useFormat, useT } from "@/i18n/client";

/** "We ship to Germany, Austria and Switzerland." with the names in the page's language. */
export function ShippingCountries({ codes }: { codes: string[] }) {
  const t = useT();
  const format = useFormat();
  const countries = format.list(codes.map((code) => t(`country.${code}` as "country.DE")));
  return <>{t("prices.shipping1", { countries })}</>;
}
