"use client";

import { DEMO_ACCOUNTS, loginInputSchema } from "@shelfwise/shared";
import { useEffect } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useAuth } from "@/components/providers/auth/use-auth";
import { useUser } from "@/components/providers/auth/use-user";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { signedInDestination } from "@/lib/auth/signed-in-destination";
import { useZodForm } from "@/lib/forms/use-zod-form";

import { AuthSubmit } from "./auth-fields/AuthSubmit";
import { Underlined } from "./auth-fields/Underlined";
import { authErrorClass, authFieldClass } from "./auth-styles";

/**
 * Filled in with the demo account, the only one that can sign in, so nobody needs to type
 * their own details.
 */
export function SignInForm({ next }: { next: string }) {
  const router = useLocalizedRouter();
  const { signIn } = useAuth();
  const { user } = useUser();
  const t = useT();
  const { email, password } = DEMO_ACCOUNTS.guest;
  const form = useZodForm(loginInputSchema, { defaultValues: { email, password } });

  // Already signed in (another tab, or the back button): go on.
  useEffect(() => {
    if (user) router.replace(signedInDestination(user, next));
  }, [user, next, router]);

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        const result = await endpoint("auth.login", { body: values });
        signIn(result);
        router.replace(signedInDestination(result.user, next));
      }}
      className="grid gap-4"
      aria-label={t("common.signIn")}
    >
      <FormField name="email" label={t("common.email")} required>
        {(field) => (
          // "username": what password managers pair with the saved password.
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
      <FormField name="password" label={t("common.password")} required>
        {(field) => (
          <Underlined>
            <PasswordInput
              autoComplete="current-password"
              inputClassName={authFieldClass}
              {...field}
            />
          </Underlined>
        )}
      </FormField>
      <FormRootError className={authErrorClass} />
      <AuthSubmit label="common.signIn" busy="signin.submitting" />
    </Form>
  );
}
