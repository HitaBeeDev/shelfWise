"use client";

import { useQuery } from "@tanstack/react-query";

import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { authKeys } from "@/lib/query-keys/account-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { SettingsSection } from "../SettingsSection/SettingsSection";
import { DeleteAccount } from "./DeleteAccount";
import { DemoUnavailable } from "./demo/DemoUnavailable";
import { ResetDemo } from "./demo/ResetDemo";
import { Profile } from "./Profile";
import { SignIn } from "./SignIn";

export const TEXT_ACTION =
  "text-sm text-ink underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/**
 * Confirmations appear only after the API has answered.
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

  const { demo } = me.data;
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
        {demo ? <DemoUnavailable /> : <SignIn me={me.data} />}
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
      {demo && <ResetDemo />}
      <div className="pt-10">
        <SettingsSection id="delete" title={t("settings.delete")} tone="danger">
          {demo ? <DemoUnavailable /> : <DeleteAccount />}
        </SettingsSection>
      </div>
    </div>
  );
}
