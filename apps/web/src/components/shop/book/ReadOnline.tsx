"use client";

import type { ReadOnline as ReadOnlineValue } from "@shelfwise/shared";

import { buttonClasses } from "@/components/ui/Button";
import { useT } from "@/i18n/client";

const COPY = {
  full: { label: "readOnline.full", note: "readOnline.fullNote" },
  borrow: { label: "readOnline.borrow", note: "readOnline.borrowNote" },
} as const;

/**
 * ★ "Read a sample" (CHECKLIST 25.1): the Internet Archive's copy of this edition, when
 * there is one a shopper can open (Open Library's preview data). Nothing at all when
 * there isn't. Says before the click that it leaves the shop and what it needs.
 */
export function ReadOnline({ value, title }: { value: ReadOnlineValue; title: string }) {
  const t = useT();
  if (!value) return null;
  const copy = COPY[value.access];
  return (
    <div className="grid justify-items-center gap-1">
      <a
        href={value.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("readOnline.label", { label: t(copy.label), title })}
        className={buttonClasses({ variant: "secondary", size: "sm" })}
      >
        {t(copy.label)}
        <svg aria-hidden viewBox="0 0 16 16" className="ml-1.5 size-3.5">
          <path
            d="M6 3h7v7M13 3 6.5 9.5M11 9v4H3V5h4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </a>
      <p className="text-xs text-ink-muted">{t(copy.note)}</p>
    </div>
  );
}
