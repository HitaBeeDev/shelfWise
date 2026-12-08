import { SavedPaymentMethods } from "@/components/account/payments/SavedPaymentMethods";
import { SettingsMasthead } from "@/components/account/settings/SettingsMasthead";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.paymentMethods");

/**
 * ★ Account → Payment methods: a settings utility in the same quiet family as Addresses.
 * See docs/DESIGN.md "Account".
 */
export default function PaymentMethodsPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <SettingsMasthead title="accountPage.paymentMethods" intro="accountIntro.paymentMethods" />
      <SavedPaymentMethods />
    </div>
  );
}
