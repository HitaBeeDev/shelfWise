import { SupportHistory } from "@/components/account/SupportHistory";
import { buttonClasses } from "@/components/ui/Button";
import { Link, T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.support");

export default function AccountSupportPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <h1 className="font-serif text-4xl tracking-tight">
            <T k="accountPage.support" />
          </h1>
          <p className="max-w-2xl text-ink-muted">
            <T k="accountIntro.support" />
          </p>
        </div>
        <Link href={routes.support()} className={buttonClasses({ variant: "secondary" })}>
          <T k="accountIntro.newMessage" />
        </Link>
      </div>
      <SupportHistory />
    </div>
  );
}
