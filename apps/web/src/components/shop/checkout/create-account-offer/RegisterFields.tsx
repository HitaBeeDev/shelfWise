"use client";

import { FormField } from "@/components/form/FormField/FormField";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

export function RegisterFields() {
  const t = useT();
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="name" label={t("common.name")} required>
          {(field) => <Input autoComplete="name" {...field} />}
        </FormField>
        <FormField name="email" label={t("common.email")} required>
          {(field) => <Input type="email" autoComplete="email" {...field} />}
        </FormField>
      </div>
      <FormField
        name="password"
        label={t("common.password")}
        hint={t("offer.passwordHint")}
        required
      >
        {(field) => <Input type="password" autoComplete="new-password" {...field} />}
      </FormField>
    </>
  );
}
