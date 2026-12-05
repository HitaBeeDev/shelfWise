import { AccountOverview } from "@/components/account/AccountOverview";
import { loadDiscovery } from "@/components/shop/home/home-data";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.overview");

/**
 * /account is where sign-in lands: the Reader's Edition (CHECKLIST §4.8). The discovery
 * picks are public catalog data, read on the server from the same cached collections as
 * the home page and streamed in (not awaited), so the reader's own sections never wait
 * for them. If the catalog can't be reached, the panel says so rather than failing.
 */
export default function AccountPage() {
  const curated = loadDiscovery().catch(() => []);
  return <AccountOverview curated={curated} />;
}
