import { ADDRESS_LABEL_MAX, type SavedAddressInput, SHIPPING_COUNTRIES } from "@shelfwise/shared";
import { useFormContext } from "react-hook-form";

import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { PostalCodeHint } from "@/components/form/PostalCodeHint";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useT } from "@/i18n/client/use-t";

export function AddressFormFields({ offerDefault }: { offerDefault: boolean }) {
  const t = useT();
  const { register } = useFormContext<SavedAddressInput>();
  return (
    <>
      <div className="grid items-start gap-3.5 sm:grid-cols-2 sm:gap-x-4">
        <FormField name="fullName" label={t("address.fullName")} required>
          {(field) => (
            <Input
              data-autofocus=""
              autoComplete="name"
              placeholder={t("addresses.namePlaceholder")}
              {...field}
            />
          )}
        </FormField>
        <FormField name="label" label={t("addresses.label")}>
          {(field) => (
            <Input
              maxLength={ADDRESS_LABEL_MAX}
              autoComplete="off"
              placeholder={t("addresses.labelPlaceholder")}
              {...field}
            />
          )}
        </FormField>
      </div>
      <FormField name="line1" label={t("address.line1")} required>
        {(field) => <Input autoComplete="address-line1" {...field} />}
      </FormField>
      <FormField name="line2" label={t("addresses.line2")}>
        {(field) => (
          <Input
            autoComplete="address-line2"
            placeholder={t("addresses.line2Placeholder")}
            {...field}
          />
        )}
      </FormField>
      <div className="grid items-start gap-3.5 sm:grid-cols-[35fr_65fr] sm:gap-x-4">
        <FormField name="postalCode" label={t("address.postalCode")} required>
          {(field) => <Input autoComplete="postal-code" inputMode="numeric" {...field} />}
        </FormField>
        <FormField name="city" label={t("address.city")} required>
          {(field) => <Input autoComplete="address-level2" {...field} />}
        </FormField>
      </div>
      <PostalCodeHint />
      <FormField name="country" label={t("address.country")} required>
        {(field) => (
          <Select autoComplete="country" {...field}>
            {SHIPPING_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {t(`country.${c.code}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      {offerDefault && <Checkbox {...register("isDefault")} label={t("addresses.makeMyDefault")} />}
      <FormRootError />
    </>
  );
}
