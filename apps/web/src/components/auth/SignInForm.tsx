"use client";

import { loginInputSchema } from "@shelfwise/shared";
import { useEffect } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useAuth } from "@/components/providers/auth/use-auth";
import { useUser } from "@/components/providers/auth/use-user";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Link } from "@/i18n/client/Link";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { signedInDestination } from "@/lib/auth/signed-in-destination";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { AuthSubmit } from "./auth-fields/AuthSubmit";
import { Underlined } from "./auth-fields/Underlined";
import { authErrorClass, authFieldClass, authLinkClass } from "./auth-styles";

/** The server merges any guest cart into the account. */
export function SignInForm({ next }: { next: string }) {
  const router = useLocalizedRouter();
  const { signIn } = useAuth();
  const { user } = useUser();
  const t = useT();
  const form = useZodForm(loginInputSchema, { defaultValues: { email: "", password: "" } });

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
      <div className="-mt-2 text-right">
        <Link
          href={routes.forgotPassword()}
          className={cn("text-[0.8125rem] text-ink-muted", authLinkClass)}
        >
          {t("signin.forgot")}
        </Link>
      </div>
      <FormRootError className={authErrorClass} />
      <AuthSubmit label="common.signIn" busy="signin.submitting" />
    </Form>
  );
}
