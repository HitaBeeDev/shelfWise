import { CheckoutMasthead } from "@/components/shop/checkout/CheckoutMasthead";
import { CheckoutView } from "@/components/shop/checkout/CheckoutView/CheckoutView";
import { privateMetadata } from "@/i18n/server/private-metadata";

export const generateMetadata = privateMetadata("checkoutPage.title");

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <CheckoutMasthead />
      <CheckoutView />
    </div>
  );
}
