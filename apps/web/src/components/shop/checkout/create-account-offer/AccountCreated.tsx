"use client";

import { Link } from "@/i18n/client/Link";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function AccountCreated({ email }: { email: string }) {
  const t = useT();
  const rich = useRich();
  return (
    <section
      aria-labelledby="account-created"
      role="status"
      className="grid gap-2 rounded-md border border-success/40 bg-success-soft p-5"
    >
      <h2 id="account-created" className="font-serif text-xl">
        {t("offer.created")}
      </h2>
      <p className="text-sm text-ink">
        {rich(
          "offer.sent",
          {
            b: <strong />,
            link: (
              <Link href={routes.account()} className="text-accent underline underline-offset-4" />
            ),
          },
          { email },
        )}
      </p>
    </section>
  );
}
