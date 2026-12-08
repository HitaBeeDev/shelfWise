"use client";

import {
  changePasswordInputSchema,
  deleteAccountInputSchema,
  type Me,
  PASSWORD_MIN_LENGTH,
  updateProfileInputSchema,
} from "@shelfwise/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { SQUARE_FIELDS } from "@/components/account/settings/fields";
import { squareButton, WishlistDialog } from "@/components/account/wishlist/WishlistDialog";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { useAuth } from "@/components/providers/AuthProvider";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useToast } from "@/components/ui/Toast";
import { Link, useLocalizedRouter, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { refreshAccessToken } from "@/lib/auth/refresh";
import { useZodForm } from "@/lib/forms";
import { authKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { SettingsLine, SettingsSection } from "./SettingsSection";

/** How long a quiet confirmation ("Saved", "Password changed") stays. */
const CONFIRM_MS = 2400;

const TEXT_ACTION =
  "text-sm text-ink underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/** A check and a few words, for a change the API has confirmed. */
function Confirmed({ children }: { children: ReactNode }) {
  return (
    <span data-st-note="" className="inline-flex items-center gap-1.5 text-sm text-ink">
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
        <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      {children}
    </span>
  );
}

/** A confirmation that shows for a moment after `flash()`. */
function useFlash() {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    on,
    flash: () => {
      clearTimeout(timer.current);
      setOn(true);
      timer.current = setTimeout(() => setOn(false), CONFIRM_MS);
    },
  };
}

/**
 * Name (edited in place, "Save changes" beside it, live only when the name changed and
 * is valid) and email with its real confirmation state. Saving refreshes the session,
 * so the header menu and the edition's greeting follow without a reload.
 */
function Profile({ me }: { me: Me }) {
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

/**
 * Password and Google as two rows. The password form lives in the compact dialog, never
 * as empty fields on the page; it keeps the rules, the visibility toggle and the current
 * password check. There is nothing to disconnect here (Google is removed in the Google
 * account), so no row can take away the last way in.
 */
function SignIn({ me }: { me: Me }) {
  const t = useT();
  const [dialog, setDialog] = useState({ open: false, key: 0 });
  const done = useFlash();
  const [doneKey, setDoneKey] = useState<"settings.passwordChanged" | "settings.passwordSet">(
    "settings.passwordChanged",
  );

  return (
    <>
      {/* First, so the last line's rule stays off (:last-child). */}
      <PasswordDialog
        key={dialog.key}
        me={me}
        open={dialog.open}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onDone={() => {
          setDoneKey(me.hasPassword ? "settings.passwordChanged" : "settings.passwordSet");
          setDialog((d) => ({ ...d, open: false }));
          done.flash();
        }}
      />
      <SettingsLine
        label={t("settings.password")}
        action={
          <button
            type="button"
            onClick={() => setDialog((d) => ({ open: true, key: d.key + 1 }))}
            className={cn(squareButton("outline"), "h-9 px-3")}
          >
            {t(me.hasPassword ? "settings.changePassword" : "settings.setPassword")}
          </button>
        }
      >
        <p className="flex flex-wrap items-center gap-x-3">
          {done.on ? (
            <Confirmed>{t(doneKey)}</Confirmed>
          ) : me.hasPassword ? (
            t("settings.passwordIsSet")
          ) : (
            <span className="text-ink-muted">{t("settings.googleOnly")}</span>
          )}
        </p>
      </SettingsLine>
      <SettingsLine label="Google">
        {me.googleLinked ? (
          <div className="grid gap-1">
            <Confirmed>{t("settings.googleConnected")}</Confirmed>
            <p className="text-sm text-ink-muted">{t("settings.googleLinked")}</p>
          </div>
        ) : (
          <div className="grid gap-2">
            <p className="text-sm text-ink-muted">{t("settings.googleConnect")}</p>
            {me.emailVerified ? (
              <div className="max-w-xs">
                <GoogleButton label={t("settings.connectGoogle")} />
              </div>
            ) : (
              <p className="text-sm text-warning">{t("settings.confirmFirst")}</p>
            )}
          </div>
        )}
      </SettingsLine>
    </>
  );
}

function PasswordDialog({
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

/**
 * "Delete my account": what really happens, from the API's own rules (the user and all
 * that hangs off it go; orders stay without the person; support messages keep the email
 * they came from; wallet gift cards are unlinked), then a compact confirmation that asks
 * for "DELETE". Keep is the default focus; the delete button waits for the API, then the
 * session ends and the reader goes home.
 */
function DeleteAccount() {
  const t = useT();
  const router = useLocalizedRouter();
  const toast = useToast();
  const { signOut } = useAuth();
  const formId = useId();
  const [dialog, setDialog] = useState({ open: false, key: 0 });

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-3">
        <p className="max-w-prose text-sm text-ink-muted">{t("settings.deleteInfo")}</p>
        <button
          type="button"
          onClick={() => setDialog((d) => ({ open: true, key: d.key + 1 }))}
          className={cn(
            squareButton(),
            "h-9 border-danger px-3 text-danger hover:bg-danger hover:text-paper",
          )}
        >
          {t("settings.deleteButton")}
        </button>
      </div>
      <DeleteDialog
        key={dialog.key}
        formId={formId}
        open={dialog.open}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onDeleted={async () => {
          await signOut();
          toast({ title: t("settings.deleted"), description: t("settings.deletedThanks") });
          router.replace(routes.home());
        }}
      />
    </>
  );
}

function DeleteDialog({
  formId,
  open,
  onClose,
  onDeleted,
}: {
  formId: string;
  open: boolean;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const t = useT();
  const form = useZodForm(deleteAccountInputSchema, {
    defaultValues: { confirm: "" as "DELETE" },
  });
  const { isSubmitting } = form.formState;
  const consequences = [
    ["settings.delete.deletedLabel", "settings.delete.deleted"],
    ["settings.delete.ordersLabel", "settings.delete.orders"],
    ["settings.delete.keptLabel", "settings.delete.kept"],
  ] as const;

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      size="form"
      title={t("settings.deleteTitle")}
      description={t("settings.deleteUndo")}
      footer={
        <>
          <button
            type="button"
            data-autofocus=""
            onClick={onClose}
            className={squareButton("quiet")}
          >
            {t("settings.keep")}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
            className={cn(
              squareButton(),
              "border-danger text-danger hover:bg-danger hover:text-paper",
            )}
          >
            {isSubmitting ? t("settings.deleting") : t("settings.deleteForever")}
          </button>
        </>
      }
    >
      <dl className="grid gap-2.5 px-6 pt-5 text-sm">
        {consequences.map(([label, text]) => (
          <div key={label} className="grid gap-0.5 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-medium">{t(label)}</dt>
            <dd className="text-ink-muted">{t(text)}</dd>
          </div>
        ))}
      </dl>
      <Form
        form={form}
        id={formId}
        onSubmit={async (values) => {
          await endpoint("account.delete", { body: values });
          await onDeleted();
        }}
        className={cn("grid gap-3 px-6 pt-4 pb-6", SQUARE_FIELDS)}
        aria-label={t("settings.deleteForm")}
      >
        <FormField name="confirm" label={t("settings.typeDelete")} required>
          {(field) => <Input autoComplete="off" spellCheck={false} {...field} />}
        </FormField>
        <FormRootError />
      </Form>
    </WishlistDialog>
  );
}

/**
 * ★ Account → Settings, the most structured page of the settings family: flat sections
 * on thin rules (title and context left, controls right): Profile, Sign-in & security,
 * Appearance (the footer's own theme switch, so they never disagree), Privacy & data (a
 * way to the privacy page, nothing duplicated), and account deletion last, apart.
 * Everything is the account's saved state from `auth.me`; confirmations appear only
 * after the API has answered.
 */
export function AccountSettings() {
  const t = useT();
  const me = useQuery({
    queryKey: authKeys.me,
    queryFn: ({ signal }) => endpoint("auth.me", { signal }),
  });

  if (me.isPending) {
    return (
      <SkeletonGroup label={t("settings.loading")} className="grid gap-px pt-8">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-none" />
        ))}
      </SkeletonGroup>
    );
  }
  if (me.isError) {
    return (
      <div className="pt-8">
        <ErrorState
          error={me.error}
          title={t("settings.error")}
          onRetry={() => void me.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="pt-4 md:pt-6">
      <SettingsSection
        id="profile"
        title={t("settings.profile")}
        description={t("settings.profileHint")}
      >
        <Profile me={me.data} />
      </SettingsSection>
      <SettingsSection
        id="sign-in"
        title={t("settings.signIn")}
        description={t("settings.signInHint")}
      >
        <SignIn me={me.data} />
      </SettingsSection>
      {/* The footer has the same switch; here it's where people look for it (§3.3). */}
      <SettingsSection
        id="appearance"
        title={t("settings.appearance")}
        description={t("settings.appearanceHint")}
      >
        <ThemeToggle className="justify-self-start" />
      </SettingsSection>
      <SettingsSection
        id="your-data"
        title={t("settings.privacy")}
        description={t("settings.dataHint")}
      >
        <Link href={routes.accountData()} className={cn(TEXT_ACTION, "justify-self-start")}>
          {t("settings.dataLink")} <span aria-hidden>→</span>
        </Link>
      </SettingsSection>
      <div className="pt-10">
        <SettingsSection id="delete" title={t("settings.delete")} tone="danger">
          <DeleteAccount />
        </SettingsSection>
      </div>
    </div>
  );
}
