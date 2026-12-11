"use client";

import type { Ref } from "react";

import { authLinkClass } from "@/components/auth/auth-styles";
import { useUser } from "@/components/providers/auth/use-user";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function ContactHeader({ titleId, ref }: { titleId: string; ref: Ref<HTMLHeadingElement> }) {
  const { user } = useUser();
  const t = useT();
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2
        ref={ref}
        id={titleId}
        tabIndex={-1}
        className="text-2xl font-semibold tracking-[-0.02em] text-ink outline-none"
      >
        {t("contact.writeTo")}
        <span className="text-vermilion">.</span>
      </h2>
      {user && (
        <Link href={routes.accountSupport()} className={cn("text-sm text-ink", authLinkClass)}>
          {t("contact.viewYourMessages")} <span aria-hidden>→</span>
        </Link>
      )}
    </header>
  );
}
