import { Suspense } from "react";

import { SettingsMotion } from "@/components/account/settings/presence";
import { SettingsMasthead } from "@/components/account/settings/SettingsMasthead";
import { SupportInbox } from "@/components/account/support/SupportInbox";
import { Skeleton } from "@/components/ui/Skeleton";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.support");

type Props = PageProps<"/[lang]/account/support">;

/** `?sent=NUMBER`: the request just sent from the contact form, opened and risen in. */
async function Inbox({ searchParams }: Pick<Props, "searchParams">) {
  const raw = (await searchParams).sent;
  const sent = Array.isArray(raw) ? raw[0] : raw;
  return <SupportInbox sent={sent ?? null} />;
}

/**
 * ★ Account → Support: the reader's support inbox, in the quiet settings family with
 * Addresses, Payment methods and Your data. See docs/DESIGN.md "Account".
 */
export default function AccountSupportPage({ searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <SettingsMotion />
      <SettingsMasthead title="accountPage.support" intro="accountIntro.support" />
      <Suspense fallback={<Skeleton className="mt-10 h-48 w-full rounded-none" />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
