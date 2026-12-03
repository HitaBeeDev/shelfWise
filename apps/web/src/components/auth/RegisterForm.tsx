"use client";

import { PASSWORD_MIN_LENGTH, registerInputSchema } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useLocalizedRouter, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { useZodForm } from "@/lib/forms";
import { routes } from "@/lib/routes";

import { AuthSubmit, Underlined } from "./auth-fields";
import { authErrorClass, authFieldClass } from "./auth-styles";

/** Create an account; the server sends the verification email and signs the user in. */
export function RegisterForm({ next }: { next: string }) {
  const router = useLocalizedRouter();
  const { signIn } = useAuth();
  const { status } = useUser();
  const t = useT();
  const form = useZodForm(registerInputSchema, {
    defaultValues: { name: "", email: "", password: "" },
  });

  // Already signed in before registering (another tab): go on. Not right after
  // registering: that goes to "check your inbox".
  const [registering, setRegistering] = useState(false);
  useEffect(() => {
    if (status === "authenticated" && !registering) router.replace(next);
  }, [status, next, router, registering]);

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        setRegistering(true);
        try {
          signIn(await endpoint("auth.register", { body: values }));
        } catch (error) {
          setRegistering(false);
          throw error;
        }
        // "Check your inbox", then on to where they were going.
        router.replace(routes.verifyEmail(next));
      }}
      className="grid gap-4"
      aria-label={t("register.form")}
    >
      <FormField name="name" label={t("common.name")} required>
        {(field) => (
          <Underlined>
            <Input autoComplete="name" className={authFieldClass} {...field} />
          </Underlined>
        )}
      </FormField>
      <FormField name="email" label={t("common.email")} required>
        {(field) => (
          // "username" so a password manager saves the new login under this email.
          <Underlined>
            <Input
              type="email"
              autoComplete="username"
              spellCheck={false}
              className={authFieldClass}
              {...field}
            />
          </Underlined>
        )}
      </FormField>
      <FormField
        name="password"
        label={t("common.password")}
        hint={t("register.passwordHint", { min: PASSWORD_MIN_LENGTH })}
        required
      >
        {(field) => (
          <Underlined>
            <PasswordInput autoComplete="new-password" inputClassName={authFieldClass} {...field} />
          </Underlined>
        )}
      </FormField>
      <FormRootError className={authErrorClass} />
      <AuthSubmit label="register.submit" busy="register.submitting" />
    </Form>
  );
}
