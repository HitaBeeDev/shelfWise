"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { SupportStatus } from "../inbox.types";
import { REQUEST_STATUS } from "./request-status-styles";

export function RequestStatus({ status }: { status: SupportStatus }) {
  const t = useT();
  return (
    <span className="col-start-1 inline-flex items-center gap-2 text-sm whitespace-nowrap sm:col-start-auto">
      <span aria-hidden className={cn("size-2 shrink-0", REQUEST_STATUS[status].dot)} />
      {t(REQUEST_STATUS[status].label)}
    </span>
  );
}
