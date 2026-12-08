import { AccountSettings } from "@/components/account/AccountSettings";
import { SettingsMotion } from "@/components/account/settings/presence";
import { SettingsMasthead } from "@/components/account/settings/SettingsMasthead";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.settings");

/**
 * ★ Account → Settings: profile, sign-in, appearance, privacy and deletion, in the quiet
 * settings family. See docs/DESIGN.md "Account".
 */
export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <SettingsMotion />
      <SettingsMasthead title="accountPage.settings" intro="accountIntro.settings" />
      <AccountSettings />
    </div>
  );
}
