import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/AdminShell";
import { SITE_URL } from "@/lib/env";

import { RootDocument } from "../root-document";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Admin", template: "%s · Shelfwise Admin" },
  robots: { index: false, follow: false },
};

/**
 * Private, per-user area (like /account): what it shows depends on who's signed in, which
 * only the browser knows, so it opts out of prerender / instant-navigation validation.
 */
export const instant = false;

/** A root layout of its own (the shop's is under `[lang]`); the admin is in English. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <RootDocument lang="en">
      <AdminShell>{children}</AdminShell>
    </RootDocument>
  );
}
