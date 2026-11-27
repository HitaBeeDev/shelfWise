"use client";

import { SHIPPING_COUNTRIES } from "@shelfwise/shared";

import { FormField } from "@/components/form/FormField";
import { PostalCodeHint } from "@/components/form/PostalCodeHint";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useT } from "@/i18n/client";

/**
 * The fields of an `addressSchema` address inside a React Hook Form: at `prefix`
 * ("shippingAddress", "billingAddress") or at the top level (no prefix, e.g. a saved
 * address). `section` scopes the browser's autocomplete, so it fills each from the right
 * saved address.
 */
export function AddressFields({
  prefix,
  section,
}: {
  prefix?: string;
  section?: "shipping" | "billing";
}) {
  const name = (field: string) => (prefix ? `${prefix}.${field}` : field);
  const auto = (token: string) => (section ? `${section} ${token}` : token);
  const t = useT();
  return (
    <>
      <FormField name={name("fullName")} label={t("address.fullName")} required>
        {(field) => <Input autoComplete={auto("name")} {...field} />}
      </FormField>
      <FormField name={name("line1")} label={t("address.line1")} required>
        {(field) => <Input autoComplete={auto("address-line1")} {...field} />}
      </FormField>
      <FormField name={name("line2")} label={t("address.line2")} hint={t("address.line2Hint")}>
        {(field) => <Input autoComplete={auto("address-line2")} {...field} />}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <FormField name={name("postalCode")} label={t("address.postalCode")} required>
          {(field) => <Input autoComplete={auto("postal-code")} inputMode="numeric" {...field} />}
        </FormField>
        <FormField name={name("city")} label={t("address.city")} required>
          {(field) => <Input autoComplete={auto("address-level2")} {...field} />}
        </FormField>
      </div>
      <PostalCodeHint prefix={prefix} />
      <FormField name={name("country")} label={t("address.country")} required>
        {(field) => (
          <Select autoComplete={auto("country")} {...field}>
            {SHIPPING_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {t(`country.${c.code}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
    </>
  );
}
