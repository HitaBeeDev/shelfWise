import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { cn } from "@/lib/utils";

import { PAGINATION_ITEM_CLASSES } from "./pagination-item-classes";

interface PageArrowProps {
  href: string | null;
  label: MessageKey;
  path: string;
}

export function PageArrow({ href, label, path }: PageArrowProps) {
  if (href === null) {
    return (
      <span aria-hidden className={cn(PAGINATION_ITEM_CLASSES, "text-ink-muted/50")}>
        <svg viewBox="0 0 16 16" className="size-4">
          <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </span>
    );
  }
  return (
    <Link href={href} className={cn(PAGINATION_ITEM_CLASSES, "text-ink hover:bg-surface-sunken")}>
      <span className="sr-only">
        <T k={label} />
      </span>
      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
        <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </Link>
  );
}
