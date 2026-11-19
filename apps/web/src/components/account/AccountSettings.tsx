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
import { useRouter } from "next/navigation";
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

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        const updated = await endpoint("account.updateProfile", { body: values });
        queryClient.setQueryData(authKeys.me, updated);
        // The header shows the name from the session: get a fresh one.
        await refreshAccessToken();
        form.reset({ name: updated.name });
        toast({ title: "Name saved", variant: "success" });
      }}
      className="grid gap-4"
      aria-label="Profile"
    >
      <FormField name="name" label="Name" required>
        {(field) => <Input autoComplete="name" {...field} />}
      </FormField>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium text-ink">Email</span>
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
          {me.email}
          {me.emailVerified ? (
            <Badge variant="success">Confirmed</Badge>
          ) : (
            <Badge variant="warning">Not confirmed yet</Badge>
          )}
        </p>
      </div>
      <FormRootError />
      <SubmitButton className="justify-self-start">Save name</SubmitButton>
    </Form>
  );
}

function PasswordForm({ me }: { me: Me }) {
  const toast = useToast();
  const form = useZodForm(changePasswordInputSchema, {
    defaultValues: { currentPassword: me.hasPassword ? "" : undefined, newPassword: "" },
  });

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        await endpoint("account.changePassword", { body: values });
        form.reset({ currentPassword: "", newPassword: "" });
        toast({ title: me.hasPassword ? "Password changed" : "Password set", variant: "success" });
      }}
      className="grid gap-4"
      aria-label="Password"
    >
      {me.hasPassword && (
        <FormField name="currentPassword" label="Current password" required>
          {(field) => <PasswordInput autoComplete="current-password" {...field} />}
        </FormField>
      )}
      <FormField
        name="newPassword"
        label={me.hasPassword ? "New password" : "Password"}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        required
      >
        {(field) => <PasswordInput autoComplete="new-password" {...field} />}
      </FormField>
      <FormRootError />
      <SubmitButton className="justify-self-start">
        {me.hasPassword ? "Change password" : "Set password"}
      </SubmitButton>
    </Form>
  );
}

function GoogleConnection({ me }: { me: Me }) {
  if (me.googleLinked) {
    return (
      <div className="grid gap-2 text-sm">
        <p className="flex items-center gap-2 text-ink">
          Google <Badge variant="success">Connected</Badge>
        </p>
        <p className="text-ink-muted">
          You can sign in with Google. To disconnect, remove Shelfwise in your Google account under
          Security → Third-party apps.
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-3 text-sm">
      <p className="text-ink-muted">
        Connect Google to sign in with one click. It only works when your Shelfwise email is
        confirmed and is the same as your Google email.
      </p>
      {me.emailVerified ? (
        <div className="grid max-w-xs gap-3">
          <GoogleButton label="Connect Google" />
        </div>
      ) : (
        <p className="text-warning">Confirm your email first, then connect Google.</p>
      )}
    </div>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const toast = useToast();
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const form = useZodForm(deleteAccountInputSchema, {
    defaultValues: { confirm: "" as "DELETE" },
  });

  return (
    <>
      <p className="text-sm text-ink-muted">
        Your account, sign-in details and saved cart are deleted. Orders stay for our accounts (we
        have to keep invoices), but your name, email and address are removed from them.
      </p>
      <Button variant="danger" className="justify-self-start" onClick={() => setOpen(true)}>
        Delete my account
      </Button>
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          form.reset();
        }}
        title="Delete your account?"
        description="This can't be undone."
      >
        <Form
          form={form}
          onSubmit={async (values) => {
            await endpoint("account.delete", { body: values });
            await signOut();
            toast({
              title: "Your account was deleted",
              description: "Thanks for reading with us.",
            });
            router.replace(routes.home());
          }}
          className="grid gap-4"
          aria-label="Confirm account deletion"
        >
          <FormField name="confirm" label='Type "DELETE" to confirm' required>
            {(field) => <Input autoComplete="off" spellCheck={false} {...field} />}
          </FormField>
          <FormRootError />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <SubmitButton variant="danger">Delete forever</SubmitButton>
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

  if (me.isPending) {
    return (
      <SkeletonGroup label="Loading your settings…" className="grid gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </SkeletonGroup>
    );
  }
  if (me.isError) {
    return (
      <ErrorState
        error={me.error}
        title="Couldn't load your settings"
        onRetry={() => void me.refetch()}
      />
    );
  }

  return (
    <div className="grid gap-6">
      <SettingsSection id="profile" title="Profile" description="How we address you.">
        <ProfileForm me={me.data} />
      </SettingsSection>
      <SettingsSection
        id="personalization"
        title="Personalised suggestions"
        description="Off unless you turn it on. You can change your mind any time."
      >
        <PersonalizationSettings />
      </SettingsSection>
      <SettingsSection
        id="interests"
        title="Your interests"
        description="Genres you like to read. They shape the “Picked for you” shelf on the homepage."
      >
        <InterestsForm userId={me.data.id} />
      </SettingsSection>
      <SettingsSection
        id="recently-viewed"
        title="Books you look at"
        description="Saved to your account, so they follow you to every device. Turning it off deletes them."
      >
        <div className="grid content-start gap-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <RememberViewingSwitch />
            <ClearViewedButton />
          </div>
          <p className="text-sm text-ink-muted">
            When on, the homepage shows the last {RECENTLY_VIEWED_MAX} books you opened and more
            like them.
          </p>
        </div>
      </SettingsSection>
      <SettingsSection
        id="hidden-suggestions"
        title="Hidden suggestions"
        description="Books you marked “Not interested” on the homepage. We leave them, and every edition of them, out."
      >
        <HiddenSuggestions />
      </SettingsSection>
      <SettingsSection
        id="password"
        title="Password"
        description={
          me.data.hasPassword
            ? undefined
            : "You sign in with Google. Add a password to sign in with email too."
        }
      >
        <PasswordForm me={me.data} />
      </SettingsSection>
      <SettingsSection id="google" title="Google">
        <GoogleConnection me={me.data} />
      </SettingsSection>
      <SettingsSection id="delete" title="Delete account" tone="danger">
        <DeleteAccount />
      </SettingsSection>
    </div>
  );
}
