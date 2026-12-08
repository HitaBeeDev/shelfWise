import { PrivacyCenter } from "@/components/account/data/PrivacyCenter";
import { SettingsMotion } from "@/components/account/settings/presence";
import { SettingsMasthead } from "@/components/account/settings/SettingsMasthead";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.data");

/**
 * ★ Account → Your data: the privacy control centre, in the quiet settings family with
 * Addresses and Payment methods. See docs/DESIGN.md "Account".
 */
export default function DataPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <SettingsMotion />
      <SettingsMasthead title="accountPage.data" intro="data.intro" />
      <PrivacyCenter />
    </div>
  );
}
