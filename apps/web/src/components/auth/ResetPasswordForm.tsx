"use client";

import { PASSWORD_MIN_LENGTH, resetPasswordInputSchema } from "@shelfwise/shared";
import Link from "next/link";
import { useState } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonClasses } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { endpoint } from "@/lib/api";
import { useZodForm } from "@/lib/forms";
import { routes } from "@/lib/routes";

/** New password, with the one-time token from the emailed link. Signs out every session. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const form = useZodForm(resetPasswordInputSchema, { defaultValues: { token, password: "" } });

  if (done) {
    return (
      <div role="status" className="grid gap-4">
        <p className="text-sm text-ink">
          Your password is changed, and you&apos;ve been signed out on every device.
        </p>
        <Link href={routes.signIn()} className={buttonClasses({ size: "lg", className: "w-full" })}>
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        await endpoint("auth.resetPassword", { body: values });
        setDone(true);
      }}
      className="grid gap-4"
      aria-label="Choose a new password"
    >
      <FormField
        name="password"
        label="New password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        required
      >
        {(field) => <PasswordInput autoComplete="new-password" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton size="lg" className="w-full">
        Set new password
      </SubmitButton>
      <p className="text-center text-sm text-ink-muted">
        Link expired?{" "}
        <Link
          href={routes.forgotPassword()}
          className="text-accent underline-offset-4 hover:underline"
        >
          Get a new one
        </Link>
      </p>
    </Form>
  );
}
