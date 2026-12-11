"use client";

import type { ReactNode } from "react";

import { FormField } from "@/components/form/FormField/FormField";
import { useUser } from "@/components/providers/auth/use-user";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";

import { StepHeading } from "../StepStage/StepHeading";

export function ContactStep({ action }: { action: ReactNode }) {
  const t = useT();
  const { user } = useUser();
  return (
    <div className="grid gap-6">
      <StepHeading
        title={t("step.contactTitle")}
        lead={t(user ? "step.contactLeadUser" : "step.contactLead")}
      />
      <FormField
        name="email"
        label={t("common.email")}
        hint={t("form.emailHint")}
        required
        className="max-w-md"
      >
        {(field) => <Input type="email" autoComplete="email" {...field} />}
      </FormField>
      {action}
    </div>
  );
}
