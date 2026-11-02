import type { Metadata } from "next";

import { AccountSettings } from "@/components/account/AccountSettings";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = { title: "Settings", robots: { index: false, follow: false } };

export default function SettingsPage() {
  return (
    <div className="grid content-start gap-6">
      <h1 className="font-serif text-4xl tracking-tight">Settings</h1>
      <AccountSettings />
    </div>
  );
}
