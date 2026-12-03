"use client";

import { loginInputSchema } from "@shelfwise/shared";
import { useEffect } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Link, useLocalizedRouter, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { useZodForm } from "@/lib/forms";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { AuthSubmit, Underlined } from "./auth-fields";
import { authErrorClass, authFieldClass, authLinkClass } from "./auth-styles";

/** Email + password sign-in. A guest cart is merged into the account by the server. */
export function SignInForm({ next }: { next: string }) {
  const router = useLocalizedRouter();
  const { signIn } = useAuth();
  const { status } = useUser();
  const t = useT();
  const form = useZodForm(loginInputSchema, { defaultValues: { email: "", password: "" } });

  // Already signed in (another tab, or the back button): go on.
  useEffect(() => {
    if (status === "authenticated") router.replace(next);
  }, [status, next, router]);

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        signIn(await endpoint("auth.login", { body: values }));
        router.replace(next);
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
