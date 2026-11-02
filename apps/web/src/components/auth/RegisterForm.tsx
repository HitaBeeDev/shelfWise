"use client";

import { PASSWORD_MIN_LENGTH, registerInputSchema } from "@shelfwise/shared";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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

/** Create an account; the server sends the verification email and signs the user in. */
export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const { signIn } = useAuth();
  const { status } = useUser();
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
