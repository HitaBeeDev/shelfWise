"use client";

import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function SavedLink({ count, onNavigate }: { count: number; onNavigate?: () => void }) {
  const t = useT();
  if (count === 0) return null;
  return (
    <Link
      href={routes.cart()}
      onClick={onNavigate}
      className="justify-self-start text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
    >
      {t("cartPage.savedCount", { count })}
    </Link>
  );
}
