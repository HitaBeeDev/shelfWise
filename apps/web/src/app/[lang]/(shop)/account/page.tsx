import { AccountOverview } from "@/components/account/AccountOverview";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.overview");

/** /account is where sign-in lands: the overview (CHECKLIST §4.8). */
export default function AccountPage() {
  return <AccountOverview />;
}
