import { AccountSettings } from "@/components/account/AccountSettings/AccountSettings";
import { SettingsMotion } from "@/components/account/settings/presence/SettingsMotion";
import { SettingsMasthead } from "@/components/account/settings/SettingsMasthead";
import { privateMetadata } from "@/i18n/server/private-metadata";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.settings");

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <SettingsMotion />
      <SettingsMasthead title="accountPage.settings" intro="accountIntro.settings" />
      <AccountSettings />
    </div>
  );
}
