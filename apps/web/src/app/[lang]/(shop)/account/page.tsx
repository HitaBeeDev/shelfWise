import { AccountOverview } from "@/components/account/AccountOverview/AccountOverview";
import { loadDiscovery } from "@/components/shop/home/home-data/load-discovery";
import { privateMetadata } from "@/i18n/server/private-metadata";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.overview");

/**
 * The discovery picks are streamed in, not awaited, so the reader's own sections never
 * wait for them.
 */
export default function AccountPage() {
  const curated = loadDiscovery().catch(() => []);
  return <AccountOverview curated={curated} />;
}
