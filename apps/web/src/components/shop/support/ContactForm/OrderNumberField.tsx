"use client";

import { PROBLEM_TOPICS } from "@shelfwise/shared";

import { Underlined } from "@/components/auth/auth-fields/Underlined";
import { authFieldClass, authLinkClass } from "@/components/auth/auth-styles";
import { useUser } from "@/components/providers/auth/use-user";
import { Input } from "@/components/ui/Input";
import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import type { FieldErrors, Values } from "./ContactForm.types";
import { Field } from "./Field";
import { fieldAria } from "./field-aria";

interface OrderNumberFieldProps {
  formId: string;
  values: Values;
  errors: FieldErrors;
  shown: boolean;
  onChange: (value: string) => void;
}

/** Opens to its height (220ms) for order topics and keeps what was typed while it's away. */
export function OrderNumberField({
  formId,
  values,
  errors,
  shown,
  onChange,
}: OrderNumberFieldProps) {
  const { user } = useUser();
  const t = useT();
  const rich = useRich();
  return (
    <div
      inert={!shown}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-[220ms] ease-page motion-reduce:transition-none",
        shown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={cn(
            "grid gap-2 pt-5 transition-[translate] duration-[220ms] ease-page motion-reduce:transition-none",
            shown ? "translate-y-0" : "-translate-y-1",
          )}
        >
          <Field id={`${formId}-orderNumber`} label={t("contact.order")} error={errors.orderNumber}>
            <Underlined>
              <Input
                {...fieldAria(formId, "orderNumber", errors)}
                value={values.orderNumber}
                placeholder="SW-2026-000123"
                spellCheck={false}
                onChange={(e) => onChange(e.target.value)}
                className={cn(authFieldClass, "font-mono")}
              />
            </Underlined>
          </Field>
          {PROBLEM_TOPICS.includes(values.topic) && values.orderNumber && user && (
            <p className="text-[0.8125rem] text-ink-muted">
              {rich("contact.returnInstead", {
                link: (
                  <Link
                    href={routes.accountOrderReturn(values.orderNumber)}
                    className={cn("text-ink", authLinkClass)}
                  />
                ),
              })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
