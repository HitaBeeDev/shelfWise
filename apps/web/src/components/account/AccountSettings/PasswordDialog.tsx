"use client";

import { changePasswordInputSchema, type Me, PASSWORD_MIN_LENGTH } from "@shelfwise/shared";
import { useId } from "react";

import { SQUARE_FIELDS } from "@/components/account/settings/fields";
import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { cn } from "@/lib/utils";

export function PasswordDialog({
  me,
  open,
  onClose,
  onDone,
}: {
  me: Me;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useT();
  const formId = useId();
  const form = useZodForm(changePasswordInputSchema, {
    defaultValues: { currentPassword: me.hasPassword ? "" : undefined, newPassword: "" },
  });
  const { isSubmitting } = form.formState;

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      title={t(me.hasPassword ? "settings.changePassword" : "settings.setPassword")}
      description={me.hasPassword ? t("settings.passwordSignOut") : t("settings.googleOnly")}
      footer={
        <>
          <button type="button" onClick={onClose} className={squareButton("quiet")}>
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
            className={squareButton("ink")}
          >
            {isSubmitting
              ? t("settings.saving")
              : t(me.hasPassword ? "settings.changePassword" : "settings.setPassword")}
          </button>
        </>
      }
    >
      <Form
        form={form}
        id={formId}
        onSubmit={async (values) => {
          await endpoint("account.changePassword", { body: values });
          form.reset({ currentPassword: "", newPassword: "" });
          onDone();
        }}
        className={cn("grid gap-3.5 px-6 pt-5 pb-6", SQUARE_FIELDS)}
        aria-label={t("settings.password")}
      >
        {me.hasPassword && (
          <FormField name="currentPassword" label={t("settings.currentPassword")} required>
            {(field) => (
              <PasswordInput data-autofocus="" autoComplete="current-password" {...field} />
            )}
          </FormField>
        )}
        <FormField
          name="newPassword"
          label={t(me.hasPassword ? "settings.newPassword" : "settings.password")}
          hint={t("register.passwordHint", { min: PASSWORD_MIN_LENGTH })}
          required
        >
          {(field) => (
            <PasswordInput
              data-autofocus={me.hasPassword ? undefined : ""}
              autoComplete="new-password"
              {...field}
            />
          )}
        </FormField>
        <FormRootError />
      </Form>
    </WishlistDialog>
  );
}
