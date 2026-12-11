"use client";

import { type Me, updateProfileInputSchema } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";

import { SQUARE_FIELDS } from "@/components/account/settings/fields";
import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { refreshAccessToken } from "@/lib/auth/refresh/refresh-access-token";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { authKeys } from "@/lib/query-keys/account-keys";
import { cn } from "@/lib/utils";

import { SettingsLine } from "../SettingsSection/SettingsLine";
import { Confirmed } from "./Confirmed";
import { useFlash } from "./use-flash";

/**
 * Saving refreshes the session, so the header menu and greeting follow without a reload.
 */
export function Profile({ me }: { me: Me }) {
  const t = useT();
  const queryClient = useQueryClient();
  const saved = useFlash();
  const form = useZodForm(updateProfileInputSchema, {
    defaultValues: { name: me.name },
    mode: "onChange",
  });
  const { isDirty, isValid, isSubmitting } = form.formState;

  return (
    <>
      <Form
        form={form}
        onSubmit={async (values) => {
          const updated = await endpoint("account.updateProfile", { body: values });
          queryClient.setQueryData(authKeys.me, updated);
          // The header shows the name from the session: get a fresh one.
          await refreshAccessToken();
          form.reset({ name: updated.name });
          saved.flash();
        }}
        className={cn("grid gap-2", SQUARE_FIELDS)}
        aria-label={t("settings.profile")}
      >
        <div className="grid items-start gap-2 sm:grid-cols-[minmax(0,22rem)_auto]">
          <FormField name="name" label={t("common.name")} required>
            {(field) => <Input autoComplete="name" {...field} />}
          </FormField>
          <div className="flex items-center gap-4 sm:mt-[1.625rem]">
            <button
              type="submit"
              disabled={!isDirty || !isValid || isSubmitting}
              aria-busy={isSubmitting || undefined}
              className={cn(squareButton("ink"), "h-11")}
            >
              {isSubmitting ? t("settings.saving") : t("settings.saveChanges")}
            </button>
            <span aria-live="polite">
              {saved.on && <Confirmed>{t("settings.saved")}</Confirmed>}
            </span>
          </div>
        </div>
        <FormRootError />
      </Form>
      <SettingsLine label={t("common.email")}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="[overflow-wrap:anywhere]">{me.email}</span>
          {me.emailVerified ? (
            <span className="inline-flex items-center gap-1 text-sm text-ink-muted">
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 text-ink">
                <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.75" />
              </svg>
              {t("settings.confirmed")}
            </span>
          ) : (
            <span className="text-sm text-warning">{t("settings.notConfirmed")}</span>
          )}
        </p>
      </SettingsLine>
    </>
  );
}
