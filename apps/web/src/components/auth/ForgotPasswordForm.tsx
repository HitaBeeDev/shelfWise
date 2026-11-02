"use client";

import { emailOnlyInputSchema } from "@shelfwise/shared";
import { useState } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Input } from "@/components/ui/Input";
import { endpoint } from "@/lib/api";
import { useZodForm } from "@/lib/forms";

/**
 * Asks for a reset link. The answer is the same whether or not the email has an account,
 * so the form can't be used to find out who shops here.
 */
export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useZodForm(emailOnlyInputSchema, { defaultValues: { email: "" } });

  if (sentTo) {
    return (
      <p role="status" className="text-sm text-ink">
        If an account exists for <strong>{sentTo}</strong>, we&apos;ve sent a link to reset the
        password. It works for 30 minutes. Check your spam folder if it doesn&apos;t arrive.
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
      aria-label="Reset password"
    >
      <FormField name="email" label="Email" required>
        {(field) => <Input type="email" autoComplete="email" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton size="lg" className="w-full">
        Send reset link
      </SubmitButton>
    </Form>
  );
}
