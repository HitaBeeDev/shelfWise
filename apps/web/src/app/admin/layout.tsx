import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Shelfwise Admin" },
  robots: { index: false, follow: false },
};

/**
 * Private, per-user area (like /account): what it shows depends on who's signed in, which
 * only the browser knows, so it opts out of prerender / instant-navigation validation.
 */
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminShell>{children}</AdminShell>;
}
