"use client";

import { loginInputSchema } from "@shelfwise/shared";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { endpoint } from "@/lib/api";
import { useZodForm } from "@/lib/forms";
import { routes } from "@/lib/routes";

/** Email + password sign-in. A guest cart is merged into the account by the server. */
export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const { signIn } = useAuth();
  const { status } = useUser();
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
      aria-label="Sign in"
    >
      <FormField name="email" label="Email" required>
        {(field) => <Input type="email" autoComplete="email" {...field} />}
      </FormField>
      <FormField name="password" label="Password" required>
        {(field) => <PasswordInput autoComplete="current-password" {...field} />}
      </FormField>
      <div className="-mt-2 text-right">
        <Link
          href={routes.forgotPassword()}
          className="text-sm text-accent underline-offset-4 hover:underline"
        >
          Forgot your password?
        </Link>
      </div>
      <FormRootError />
      <SubmitButton size="lg" className="w-full">
        Sign in
      </SubmitButton>
    </Form>
  );
}
