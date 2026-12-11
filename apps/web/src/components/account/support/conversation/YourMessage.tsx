"use client";

import type { SupportRequest } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

type YourMessageProps = Pick<
  SupportRequest,
  "createdAt" | "number" | "orderNumber" | "attachmentCount" | "message"
>;

export function YourMessage(props: YourMessageProps) {
  const { createdAt, number, orderNumber, attachmentCount, message } = props;
  const t = useT();
  const format = useFormat();
  return (
    <div className="grid gap-1.5">
      <p className="flex flex-wrap gap-x-3 text-xs text-ink-muted">
        <span>{t("inbox.you")}</span>
        <time dateTime={createdAt}>{format.dateTime(createdAt)}</time>
        <span className="font-mono">{number}</span>
        {orderNumber && (
          <Link
            href={routes.accountOrder(orderNumber)}
            className="font-mono text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
          >
            {orderNumber}
          </Link>
        )}
        {attachmentCount > 0 && (
          <span>
            {t(attachmentCount === 1 ? "inbox.images.one" : "inbox.images.other", {
              count: attachmentCount,
            })}
          </span>
        )}
      </p>
      <p className="whitespace-pre-line">{message}</p>
    </div>
  );
}
