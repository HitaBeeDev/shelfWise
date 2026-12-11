"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function InCartNote({ copies, children }: { copies: number; children?: React.ReactNode }) {
  const t = useT();
  return (
    <p role="status" className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-ink">
      <span className="font-medium">
        {t(copies === 1 ? "addToCart.inCart.one" : "addToCart.inCart.other", { count: copies })}
      </span>{" "}
      {children}{" "}
      <Link href={routes.cart()} className="text-accent underline-offset-4 hover:underline">
        {t("common.viewCart")}
      </Link>
    </p>
  );
}
