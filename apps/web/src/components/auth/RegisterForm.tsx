"use client";

import { PASSWORD_MIN_LENGTH, registerInputSchema } from "@shelfwise/shared";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { useZodForm } from "@/lib/forms";

/** Create an account; the server sends the verification email and signs the user in. */
export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const toast = useToast();
  const { signIn } = useAuth();
  const { status } = useUser();
  const form = useZodForm(registerInputSchema, {
    defaultValues: { name: "", email: "", password: "" },
  });

  // Already signed in: go on (also runs right after registering, harmlessly).
  useEffect(() => {
    if (status === "authenticated") router.replace(next);
  }, [status, next, router]);

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        signIn(await endpoint("auth.register", { body: values }));
        toast({
          title: "Welcome to Shelfwise!",
          description: `We sent a link to ${values.email} to confirm your email.`,
          variant: "success",
        });
        router.replace(next);
      }}
      className="grid gap-4"
      aria-label="Create account"
    >
      <FormField name="name" label="Name" required>
        {(field) => <Input autoComplete="name" {...field} />}
      </FormField>
      <FormField name="email" label="Email" required>
        {(field) => <Input type="email" autoComplete="email" {...field} />}
      </FormField>
      <FormField
        name="password"
        label="Password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        required
      >
        {(field) => <PasswordInput autoComplete="new-password" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton size="lg" className="w-full">
        Create account
      </SubmitButton>
    </Form>
  );
}
