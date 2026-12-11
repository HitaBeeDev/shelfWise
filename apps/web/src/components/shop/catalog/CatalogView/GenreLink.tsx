import { type ReactNode } from "react";

import { Link } from "@/i18n/client/Link";
import { cn } from "@/lib/utils";

/**
 */
export function GenreLink({
  href,
  label,
  active,
  count,
}: {
  href: string;
  label: ReactNode;
  active: boolean;
  count?: number;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/g flex h-8 items-center justify-between gap-3 px-2.5 text-[0.875rem] text-ink",
        "transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-ink/5",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink",
        "aria-[current=page]:bg-ink aria-[current=page]:font-semibold aria-[current=page]:text-paper aria-[current=page]:hover:bg-ink",
      )}
    >
      <span className="truncate transition-[translate] duration-(--motion-fast) ease-page group-hover/g:translate-x-[3px]">
        {label}
      </span>
      {count !== undefined && <span className="text-xs tabular-nums opacity-70">{count}</span>}
    </Link>
  );
}
