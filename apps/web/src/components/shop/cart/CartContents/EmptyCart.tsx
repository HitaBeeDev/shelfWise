"use client";

import type { ReactNode } from "react";

import { buttonClasses } from "@/components/ui/button-classes";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { EmptyShelf } from "../EmptyShelf";

interface EmptyCartProps {
  drawer: boolean;
  saved: ReactNode;
  onNavigate?: () => void;
}

export function EmptyCart({ drawer, saved, onNavigate }: EmptyCartProps) {
  const t = useT();
  if (drawer) {
    return (
      <div className="grid gap-6">
        <EmptyShelf onClose={onNavigate} />
        {saved}
      </div>
    );
  }
  return (
    <div className="grid gap-8">
      <EmptyState
        title={t("cartPage.empty")}
        description={t("cartPage.emptyHint")}
        action={
          <Link
            href={routes.books()}
            onClick={onNavigate}
            className={buttonClasses({ variant: "secondary" })}
          >
            {t("cartPage.browse")}
          </Link>
        }
        className="my-6"
      />
      {saved}
    </div>
  );
}
