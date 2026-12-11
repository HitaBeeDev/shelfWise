"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { cn } from "@/lib/utils";

import { actionArrow, stepAction } from "../checkout-styles";

export function PlainState({
  title,
  hint,
  href,
  action,
}: {
  title: string;
  hint: string;
  href: string;
  action: string;
}) {
  return (
    <div className="grid justify-items-start gap-1 border-t border-ink py-6">
      <p className="text-lg font-medium">{title}</p>
      <p className="text-ink-muted">{hint}</p>
      <Link href={href} className={cn(stepAction(), "mt-4")}>
        {action}
        <Arrow className={actionArrow} />
      </Link>
    </div>
  );
}
