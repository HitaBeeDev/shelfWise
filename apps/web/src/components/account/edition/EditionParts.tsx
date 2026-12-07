import type { ReactNode } from "react";

import { pad2 } from "./edition-data";

/** The magazine's own "way in": a label with a drawn underline and the circled arrow. */
export { ArrowLink as EditionLink } from "@/components/shop/home/SectionHead";

/**
 * A section's running head, as in the home page's issues: "01 — Your personal library",
 * the number in the italic serif, the name in bold grotesk capitals. `light` for dark fields.
 */
export function SectionLabel({
  n,
  children,
  tone = "dark",
  aside,
}: {
  n: number;
  children: ReactNode;
  tone?: "light" | "dark";
  /** Something on the right of the same line (the discovery's source, a count). */
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
      <p className="flex items-baseline gap-2.5">
        <span className="font-editorial text-base italic">{pad2(n)}</span>
        <span aria-hidden className={tone === "light" ? "opacity-60" : "opacity-50"}>
          —
        </span>
        <span className="font-bold tracking-[0.01em] uppercase">{children}</span>
      </p>
      {aside}
    </div>
  );
}
