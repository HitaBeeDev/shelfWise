"use client";

import { emailOnlyInputSchema } from "@shelfwise/shared";
import { useState } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Input } from "@/components/ui/Input";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { useZodForm } from "@/lib/forms/use-zod-form";

/**
 * Asks for a reset link. The answer is the same whether or not the email has an account,
 * so the form can't be used to find out who shops here.
 */
export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useZodForm(emailOnlyInputSchema, { defaultValues: { email: "" } });
  const t = useT();
  const rich = useRich();

  if (sentTo) {
    return (
      <p role="status" className="text-sm text-ink">
        {rich("forgot.sent", { b: <strong /> }, { email: sentTo })}
      </p>
    );
  }

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        await endpoint("auth.forgotPassword", { body: values });
        setSentTo(values.email);
      }}
      className="grid gap-4"
      aria-label={t("forgot.form")}
    >
      <FormField name="email" label={t("common.email")} required>
        {(field) => <Input type="email" autoComplete="email" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton size="lg" className="w-full">
        {t("forgot.send")}
      </SubmitButton>
    </Form>
  );
}
