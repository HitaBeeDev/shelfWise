"use client";

import { registerInputSchema } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { Form } from "@/components/form/Form";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useAuth } from "@/components/providers/auth/use-auth";
import { useUser } from "@/components/providers/auth/use-user";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { forgetGuestDetails } from "@/lib/checkout-handoff/forget-guest-details";
import { readGuestDetails } from "@/lib/checkout-handoff/read-guest-details";
import { useZodForm } from "@/lib/forms/use-zod-form";

import { AccountCreated } from "./create-account-offer/AccountCreated";
import { EmailTakenNote } from "./create-account-offer/EmailTakenNote";
import { RegisterFields } from "./create-account-offer/RegisterFields";

/**
 * After a guest purchase: turn the details just used into an account with one password.
 * The order joins the account once the email is confirmed (never before: otherwise
 * anyone could register a stranger's email and see their orders).
 */
export function CreateAccountOffer({ orderNumber }: { orderNumber: string }) {
  const { status } = useUser();
  const { signIn } = useAuth();
  const [created, setCreated] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const t = useT();
  const form = useZodForm(registerInputSchema, {
    defaultValues: { email: "", name: "", password: "" },
  });

  useEffect(() => {
    const details = readGuestDetails(orderNumber);
    if (details) form.reset({ email: details.email, name: details.name, password: "" });
  }, [orderNumber, form]);

  if (created) return <AccountCreated email={created} />;
  if (status !== "unauthenticated") return null;

  return (
    <section
      aria-labelledby="create-account"
      className="grid gap-4 rounded-md border border-line bg-surface p-5"
    >
      <div className="grid gap-1">
        <h2 id="create-account" className="font-serif text-xl">
          {t("offer.title")}
        </h2>
        <p className="text-sm text-ink-muted">{t("offer.body")}</p>
      </div>
      <Form
        form={form}
        onSubmit={async (values) => {
          setEmailTaken(false);
          try {
            signIn(await endpoint("auth.register", { body: values }));
          } catch (error) {
            if (error instanceof ApiError && error.statusCode === 409) setEmailTaken(true);
            throw error; // the form shows it on the email field
          }
          forgetGuestDetails(orderNumber);
          setCreated(values.email);
        }}
        className="grid gap-4"
      >
        <RegisterFields />
        <FormRootError />
        {emailTaken && <EmailTakenNote orderNumber={orderNumber} />}
        <SubmitButton className="justify-self-start">{t("offer.create")}</SubmitButton>
      </Form>
    </section>
  );
}
