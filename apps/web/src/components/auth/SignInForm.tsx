"use client";

import { loginInputSchema } from "@shelfwise/shared";
import { type ReactNode, useEffect } from "react";
import { useFormState } from "react-hook-form";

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

import { Arrow } from "../shop/home/Arrow";

/**
 * The sign-in fields: square, 48px, a thin ink frame on a warm white. On focus the frame
 * darkens and a 2px ink line draws in from the left along the bottom (180ms); nothing
 * changes size.
 */
const fieldClass =
  "h-12 rounded-none border-ink/50 bg-surface/70 px-3.5 text-[0.9375rem] transition-[border-color,background-color] duration-[180ms] focus-visible:border-ink focus-visible:bg-surface focus-visible:ring-0 aria-invalid:border-vermilion-deep aria-invalid:focus-visible:ring-0";

function Underlined({ children }: { children: ReactNode }) {
  return (
    <span className="group/field relative block">
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-ink transition-transform duration-[180ms] ease-page group-focus-within/field:scale-x-100 group-has-[[aria-invalid=true]]/field:bg-vermilion-deep motion-reduce:transition-none"
      />
    </span>
  );
}

/**
 * The one lime button: full width, 50px, "SIGN IN →". While the request runs the arrow
 * gives way to a small spinner, the label says so, and the button can't be pressed again;
 * the page moves on only when the server has said yes.
 */
function SignInButton() {
  const { isSubmitting } = useFormState();
  const t = useT();
  return (
    <button
      type="submit"
      disabled={isSubmitting}
      aria-busy={isSubmitting || undefined}
      className="group/submit flex h-[3.125rem] w-full items-center justify-between gap-4 bg-lime px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-[#171714] uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-[#d0dc66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.985] active:duration-[80ms] disabled:cursor-wait motion-reduce:transition-none"
    >
      <span aria-live="polite">{isSubmitting ? t("signin.submitting") : t("common.signIn")}</span>
      {isSubmitting ? (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      ) : (
        <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/submit:translate-x-1 motion-reduce:transition-none" />
      )}
    </button>
  );
}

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
              className={fieldClass}
              {...field}
            />
          </Underlined>
        )}
      </FormField>
      <FormField name="password" label={t("common.password")} required>
        {(field) => (
          <Underlined>
            <PasswordInput autoComplete="current-password" inputClassName={fieldClass} {...field} />
          </Underlined>
        )}
      </FormField>
      <div className="-mt-2 text-right">
        <Link
          href={routes.forgotPassword()}
          className="text-[0.8125rem] text-ink-muted underline decoration-ink/25 underline-offset-4 transition-[color,text-decoration-color] duration-[160ms] hover:text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {t("signin.forgot")}
        </Link>
      </div>
      <FormRootError className="rounded-none border-0 border-l-2 border-vermilion bg-vermilion/[0.06] text-ink" />
      <SignInButton />
    </Form>
  );
}
