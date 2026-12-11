import { Suspense } from "react";

import { SettingsMotion } from "@/components/account/settings/presence/SettingsMotion";
import { SettingsMasthead } from "@/components/account/settings/SettingsMasthead";
import { Skeleton } from "@/components/ui/Skeleton";
import { privateMetadata } from "@/i18n/server/private-metadata";

import { SupportInboxFromSearchParams } from "./SupportInboxFromSearchParams";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.support");

type Props = PageProps<"/[lang]/account/support">;

export default function AccountSupportPage({ searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <SettingsMotion />
      <SettingsMasthead title="accountPage.support" intro="accountIntro.support" />
      <Suspense fallback={<Skeleton className="mt-10 h-48 w-full rounded-none" />}>
        <SupportInboxFromSearchParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
