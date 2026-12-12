import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";

import { RollingValue } from "../motion/RollingValue";

export function LibraryCount({
  value,
  label,
  href,
  link,
}: {
  value: number | null;
  label: string;
  href: string;
  link: string;
}) {
  return (
    <div className="grid content-start gap-1">
      <dt className="order-2 text-sm text-[#f3f0e7]/80">{label}</dt>
      <dd className="order-1 text-[clamp(2.5rem,2rem+1.4vw,3.25rem)] leading-[0.9] font-normal tracking-[-0.04em] tabular-nums">
        {/* A count that couldn't be loaded is a dash, never a zero. */}
        <RollingValue
          value={value === null ? "–" : String(value)}
          label={value === null ? "" : String(value)}
        />
      </dd>
      <dd className="order-3 pt-1">
        <Link
          href={href}
          className="group/to inline-flex items-center gap-1.5 text-xs font-semibold text-[#f3f0e7]/85 uppercase hover:text-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current pointer-coarse:py-1"
        >
          {link}
          <Arrow className="size-3 transition-[translate] duration-(--motion-fast) ease-page group-hover/to:translate-x-(--hover-nudge)" />
        </Link>
      </dd>
    </div>
  );
}
