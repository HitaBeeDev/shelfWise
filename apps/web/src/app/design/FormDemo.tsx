"use client";

import { loginInputSchema, PASSWORD_MIN_LENGTH } from "@shelfwise/shared";
import { z } from "zod";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/toast/use-toast";
import { useZodForm } from "@/lib/forms/use-zod-form";

import { fakeRegister } from "./fakeRegister";

const formSchema = loginInputSchema.extend({
  name: z.string().trim().min(1),
  password: z.string().min(PASSWORD_MIN_LENGTH),
});

export function FormDemo() {
  const toast = useToast();
  const form = useZodForm(formSchema, {
    defaultValues: { name: "", email: "", password: "" },
  });

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        await fakeRegister(values);
        toast({ title: `Welcome, ${values.name}!`, variant: "success" });
        form.reset();
      }}
      className="grid max-w-md gap-4"
    >
      <p className="text-xs text-ink-muted">
        Try <code className="font-mono">taken@shelfwise.test</code> (field error from the server) or
        the password <code className="font-mono">fail-on-server</code> (form-level error).
      </p>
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
        {(field) => <Input type="password" autoComplete="new-password" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton className="justify-self-start">Create account</SubmitButton>
    </Form>
  );
}
