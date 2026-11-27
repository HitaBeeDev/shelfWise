import { AccountSettings } from "@/components/account/AccountSettings";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.settings");

export default function SettingsPage() {
  return (
    <div className="grid content-start gap-6">
      <h1 className="font-serif text-4xl tracking-tight">
        <T k="accountPage.settings" />
      </h1>
      <AccountSettings />
    </div>
  );
}
