import type { Metadata } from "next";
import Link from "next/link";

import { SupportHistory } from "@/components/account/SupportHistory";
import { buttonClasses } from "@/components/ui/Button";
import { routes } from "@/lib/routes";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = { title: "Support", robots: { index: false, follow: false } };

export default function AccountSupportPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <h1 className="font-serif text-4xl tracking-tight">Support</h1>
          <p className="max-w-2xl text-ink-muted">Your messages to us and our answers.</p>
        </div>
        <Link href={routes.support()} className={buttonClasses({ variant: "secondary" })}>
          New message
        </Link>
      </div>
      <SupportHistory />
    </div>
  );
}
