import type { ReactNode } from "react";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";

export function QuietLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group/q inline-flex items-center gap-1.5 text-xs font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:py-1"
    >
      {children}
      <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/q:translate-x-(--hover-nudge)" />
    </Link>
  );
}
