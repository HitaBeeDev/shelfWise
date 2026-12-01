"use client";

import { registerInputSchema } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useAuth, useUser } from "@/components/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { Link, useRich, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { forgetGuestDetails, readGuestDetails } from "@/lib/checkout-handoff";
import { useZodForm } from "@/lib/forms";
import { routes } from "@/lib/routes";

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
  const rich = useRich();
  const form = useZodForm(registerInputSchema, {
    defaultValues: { email: "", name: "", password: "" },
  });

  useEffect(() => {
    const details = readGuestDetails(orderNumber);
    if (details) form.reset({ email: details.email, name: details.name, password: "" });
  }, [orderNumber, form]);

  // Signed-in readers already have an account (and loading shows nothing yet).
  if (status !== "unauthenticated" && !created) return null;

  if (created) {
    return (
      <section
        aria-labelledby="account-created"
        role="status"
        className="grid gap-2 rounded-md border border-success/40 bg-success-soft p-5"
      >
        <h2 id="account-created" className="font-serif text-xl">
          {t("offer.created")}
        </h2>
        <p className="text-sm text-ink">
          {rich(
            "offer.sent",
            {
              b: <strong />,
              link: (
                <Link
                  href={routes.account()}
                  className="text-accent underline underline-offset-4"
                />
              ),
            },
            { email: created },
          )}
        </p>
      </section>
    );
  }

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
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField name="name" label={t("common.name")} required>
            {(field) => <Input autoComplete="name" {...field} />}
          </FormField>
          <FormField name="email" label={t("common.email")} required>
            {(field) => <Input type="email" autoComplete="email" {...field} />}
          </FormField>
        </div>
        <FormField
          name="password"
          label={t("common.password")}
          hint={t("offer.passwordHint")}
          required
        >
          {(field) => <Input type="password" autoComplete="new-password" {...field} />}
        </FormField>
        <FormRootError />
        {emailTaken && (
          <p className="text-sm text-ink-muted">
            {rich("offer.taken", {
              link: (
                <Link
                  href={routes.signIn(
                    `${routes.checkoutConfirmation()}?order=${encodeURIComponent(orderNumber)}`,
                  )}
                  className="text-accent underline underline-offset-4"
                />
              ),
            })}
          </p>
        )}
        <SubmitButton className="justify-self-start">{t("offer.create")}</SubmitButton>
      </Form>
    </section>
  );
}
