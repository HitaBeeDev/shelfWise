import { AddressBook } from "@/components/account/addresses/AddressBook";
import { SettingsMasthead } from "@/components/account/settings/SettingsMasthead";
import { privateMetadata } from "@/i18n/server/private-metadata";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.addresses");

export default function AddressesPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <SettingsMasthead title="accountPage.addresses" intro="accountIntro.addresses" />
      <AddressBook />
    </div>
  );
}
