"use client";

import { PASSWORD_MIN_LENGTH, resetPasswordInputSchema } from "@shelfwise/shared";
import { useState } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonClasses } from "@/components/ui/button-classes";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { routes } from "@/lib/routes";

/** Signs out every session. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const form = useZodForm(resetPasswordInputSchema, { defaultValues: { token, password: "" } });
  const t = useT();
  const rich = useRich();

  if (done) {
    return (
      <div role="status" className="grid gap-4">
        <p className="text-sm text-ink">{t("reset.done")}</p>
        <Link href={routes.signIn()} className={buttonClasses({ size: "lg", className: "w-full" })}>
          {t("common.signIn")}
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
      aria-label={t("reset.title")}
    >
      <FormField
        name="password"
        label={t("reset.newPassword")}
        hint={t("register.passwordHint", { min: PASSWORD_MIN_LENGTH })}
        required
      >
        {(field) => <PasswordInput autoComplete="new-password" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton size="lg" className="w-full">
        {t("reset.submit")}
      </SubmitButton>
      <p className="text-center text-sm text-ink-muted">
        {rich("reset.expired", {
          link: (
            <Link
              href={routes.forgotPassword()}
              className="text-accent underline-offset-4 hover:underline"
            />
          ),
        })}
      </p>
    </Form>
  );
}
