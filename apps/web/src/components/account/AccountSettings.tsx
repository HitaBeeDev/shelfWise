"use client";

import {
  changePasswordInputSchema,
  deleteAccountInputSchema,
  type Me,
  PASSWORD_MIN_LENGTH,
  RECENTLY_VIEWED_MAX,
  updateProfileInputSchema,
} from "@shelfwise/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { GoogleButton } from "@/components/auth/GoogleButton";
import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  ClearViewedButton,
  RememberViewingSwitch,
} from "@/components/shop/personal/RememberViewingSwitch";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { useLocalizedRouter, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { refreshAccessToken } from "@/lib/auth/refresh";
import { useZodForm } from "@/lib/forms";
import { authKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

import { HiddenSuggestions } from "./HiddenSuggestions";
import { InterestsForm } from "./InterestsForm";
import { PersonalizationSettings } from "./PersonalizationSettings";
import { SettingsSection } from "./SettingsSection";

function ProfileForm({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const form = useZodForm(updateProfileInputSchema, { defaultValues: { name: me.name } });
  const t = useT();

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        const updated = await endpoint("account.updateProfile", { body: values });
        queryClient.setQueryData(authKeys.me, updated);
        // The header shows the name from the session: get a fresh one.
        await refreshAccessToken();
        form.reset({ name: updated.name });
        toast({ title: t("settings.nameSaved"), variant: "success" });
      }}
      className="grid gap-4"
      aria-label={t("settings.profile")}
    >
      <FormField name="name" label={t("common.name")} required>
        {(field) => <Input autoComplete="name" {...field} />}
      </FormField>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium text-ink">{t("common.email")}</span>
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
          {me.email}
          {me.emailVerified ? (
            <Badge variant="success">{t("settings.confirmed")}</Badge>
          ) : (
            <Badge variant="warning">{t("settings.notConfirmed")}</Badge>
          )}
        </p>
      </div>
      <FormRootError />
      <SubmitButton className="justify-self-start">{t("settings.saveName")}</SubmitButton>
    </Form>
  );
}

function PasswordForm({ me }: { me: Me }) {
  const toast = useToast();
  const form = useZodForm(changePasswordInputSchema, {
    defaultValues: { currentPassword: me.hasPassword ? "" : undefined, newPassword: "" },
  });
  const t = useT();

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        await endpoint("account.changePassword", { body: values });
        form.reset({ currentPassword: "", newPassword: "" });
        toast({
          title: t(me.hasPassword ? "settings.passwordChanged" : "settings.passwordSet"),
          variant: "success",
        });
      }}
      className="grid gap-4"
      aria-label={t("settings.password")}
    >
      {me.hasPassword && (
        <FormField name="currentPassword" label={t("settings.currentPassword")} required>
          {(field) => <PasswordInput autoComplete="current-password" {...field} />}
        </FormField>
      )}
      <FormField
        name="newPassword"
        label={t(me.hasPassword ? "settings.newPassword" : "settings.password")}
        hint={t("register.passwordHint", { min: PASSWORD_MIN_LENGTH })}
        required
      >
        {(field) => <PasswordInput autoComplete="new-password" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton className="justify-self-start">
        {t(me.hasPassword ? "settings.changePassword" : "settings.setPassword")}
      </SubmitButton>
    </Form>
  );
}

function GoogleConnection({ me }: { me: Me }) {
  const t = useT();
  if (me.googleLinked) {
    return (
      <div className="grid gap-2 text-sm">
        <p className="flex items-center gap-2 text-ink">
          Google <Badge variant="success">{t("settings.googleConnected")}</Badge>
        </p>
        <p className="text-ink-muted">{t("settings.googleLinked")}</p>
      </div>
    );
  }
  return (
    <div className="grid gap-3 text-sm">
      <p className="text-ink-muted">{t("settings.googleConnect")}</p>
      {me.emailVerified ? (
        <div className="grid max-w-xs gap-3">
          <GoogleButton label={t("settings.connectGoogle")} />
        </div>
      ) : (
        <p className="text-warning">{t("settings.confirmFirst")}</p>
      )}
    </div>
  );
}

function DeleteAccount() {
  const router = useLocalizedRouter();
  const toast = useToast();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const t = useT();
  const form = useZodForm(deleteAccountInputSchema, {
    defaultValues: { confirm: "" as "DELETE" },
  });

  return (
    <>
      <p className="text-sm text-ink-muted">{t("settings.deleteInfo")}</p>
      <Button variant="danger" className="justify-self-start" onClick={() => setOpen(true)}>
        {t("settings.deleteButton")}
      </Button>
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          form.reset();
        }}
        title={t("settings.deleteTitle")}
        description={t("settings.deleteUndo")}
      >
        <Form
          form={form}
          onSubmit={async (values) => {
            await endpoint("account.delete", { body: values });
            await signOut();
            toast({
              title: t("settings.deleted"),
              description: t("settings.deletedThanks"),
            });
            router.replace(routes.home());
          }}
          className="grid gap-4"
          aria-label={t("settings.deleteForm")}
        >
          <FormField name="confirm" label={t("settings.typeDelete")} required>
            {(field) => <Input autoComplete="off" spellCheck={false} {...field} />}
          </FormField>
          <FormRootError />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t("settings.keep")}
            </Button>
            <SubmitButton variant="danger">{t("settings.deleteForever")}</SubmitButton>
          </div>
        </Form>
      </Dialog>
    </>
  );
}

/** Name, interests, password, Google and account deletion, for the signed-in user. */
export function AccountSettings() {
  const me = useQuery({
    queryKey: authKeys.me,
    queryFn: ({ signal }) => endpoint("auth.me", { signal }),
  });
  const t = useT();

  if (me.isPending) {
    return (
      <SkeletonGroup label={t("settings.loading")} className="grid gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </SkeletonGroup>
    );
  }
  if (me.isError) {
    return (
      <ErrorState error={me.error} title={t("settings.error")} onRetry={() => void me.refetch()} />
    );
  }

  return (
    <div className="grid gap-6">
      <SettingsSection
        id="profile"
        title={t("settings.profile")}
        description={t("settings.profileHint")}
      >
        <ProfileForm me={me.data} />
      </SettingsSection>
      <SettingsSection
        id="personalization"
        title={t("settings.personalization")}
        description={t("settings.personalizationHint")}
      >
        <PersonalizationSettings />
      </SettingsSection>
      <SettingsSection
        id="interests"
        title={t("settings.interests")}
        description={t("settings.interestsHint")}
      >
        <InterestsForm userId={me.data.id} />
      </SettingsSection>
      <SettingsSection
        id="recently-viewed"
        title={t("settings.viewed")}
        description={t("settings.viewedHint")}
      >
        <div className="grid content-start gap-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <RememberViewingSwitch />
            <ClearViewedButton />
          </div>
          <p className="text-sm text-ink-muted">
            {t("settings.viewedNote", { max: RECENTLY_VIEWED_MAX })}
          </p>
        </div>
      </SettingsSection>
      <SettingsSection
        id="hidden-suggestions"
        title={t("settings.hidden")}
        description={t("settings.hiddenHint")}
      >
        <HiddenSuggestions />
      </SettingsSection>
      <SettingsSection
        id="password"
        title={t("settings.password")}
        description={me.data.hasPassword ? undefined : t("settings.googleOnly")}
      >
        <PasswordForm me={me.data} />
      </SettingsSection>
      <SettingsSection id="google" title="Google">
        <GoogleConnection me={me.data} />
      </SettingsSection>
      <SettingsSection id="delete" title={t("settings.delete")} tone="danger">
        <DeleteAccount />
      </SettingsSection>
    </div>
  );
}
