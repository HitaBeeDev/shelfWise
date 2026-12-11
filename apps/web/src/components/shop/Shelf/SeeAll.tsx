import type { ReactNode } from "react";

import { Link } from "@/i18n/client/Link";
import { T } from "@/i18n/client/T";

export function SeeAll({ href, children }: { href: string; children?: ReactNode }) {
  return (
    <Link
      href={href}
      className="group/see inline-flex shrink-0 items-center gap-1.5 rounded-sm text-sm font-medium text-ink underline decoration-line-strong underline-offset-[6px] transition-[text-decoration-color] duration-(--motion-hover) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      {children ?? <T k="shelf.seeAll" />}
      <span
        aria-hidden
        className="transition-transform duration-(--motion-hover) ease-emphasis group-hover/see:translate-x-1"
      >
        →
      </span>
    </Link>
  );
}
