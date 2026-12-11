"use client";

import type { CartItem } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { NOTICE, NOTICE_TONE } from "./CartLine.constants";

export function LineNotice({ item, className }: { item: CartItem; className?: string }) {
  const t = useT();
  if (!item.notice) return null;
  return (
    <p className={cn(className, "px-2 py-1 text-xs", NOTICE_TONE[item.notice])}>
      {NOTICE[item.notice](item, t)}
    </p>
  );
}
