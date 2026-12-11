"use client";

import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { routes } from "@/lib/routes";

/** The email has an account already: sign in and come back to this order. */
export function EmailTakenNote({ orderNumber }: { orderNumber: string }) {
  const rich = useRich();
  const back = `${routes.checkoutConfirmation()}?order=${encodeURIComponent(orderNumber)}`;
  return (
    <p className="text-sm text-ink-muted">
      {rich("offer.taken", {
        link: (
          <Link href={routes.signIn(back)} className="text-accent underline underline-offset-4" />
        ),
      })}
    </p>
  );
}
