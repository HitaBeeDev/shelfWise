"use client";

import type { WishlistList } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { useT } from "@/i18n/client/use-t";

import { isShared } from "../collection/is-shared";
import { PrivacyMark } from "./PrivacyMark";

interface ListActionsProps {
  current: WishlistList;
  tools?: ReactNode;
  onManage: () => void;
}

export function ListActions({ current, tools, onManage }: ListActionsProps) {
  const t = useT();
  const shared = isShared(current);
  const privacy = t(shared ? "wishPage.sharedState" : "wishPage.private");
  return (
    <div className="flex basis-full flex-wrap items-center gap-x-3 gap-y-2 sm:ml-auto sm:basis-auto sm:justify-end sm:gap-x-4">
      {tools}
      {tools && <span aria-hidden className="hidden h-6 w-px bg-line md:block" />}
      <p
        title={privacy}
        className="ml-auto flex items-center gap-1.5 text-sm text-ink-muted sm:ml-0"
      >
        <PrivacyMark shared={shared} />
        <span className="max-sm:sr-only">{privacy}</span>
      </p>
      <button
        type="button"
        onClick={onManage}
        aria-haspopup="dialog"
        aria-label={t("wishPage.manageLabel", { name: current.name })}
        className="inline-flex h-10 items-center gap-2 border border-ink px-3 text-sm font-medium text-ink transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:px-4"
      >
        <span className="max-sm:sr-only">{t("wishPage.manage")}</span>
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
          <circle cx="8" cy="8" r="1.1" fill="currentColor" />
          <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
        </svg>
      </button>
    </div>
  );
}
