import { PaymentMethods } from "@/components/account/PaymentMethods";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.paymentMethods");

export default function PaymentMethodsPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="accountPage.paymentMethods" />
        </h1>
        <p className="max-w-2xl text-ink-muted">
          <T k="accountIntro.paymentMethods" />
        </p>
      </div>
      <PaymentMethods />
    </div>
  );
}
