"use client";

import { RollingValue } from "@/components/account/edition/motion/RollingValue";
import { useT } from "@/i18n/client/use-t";
import { pad2 } from "@/lib/pad2";

export function CircleHeader({ count }: { count: number }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink pb-2">
      <h2 id="circle-title" className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">
        {t("circle.yours")}
      </h2>
      <p className="text-sm text-ink-muted tabular-nums">
        <RollingValue
          value={t(count === 1 ? "circle.count.one" : "circle.count.other", {
            count: pad2(count),
          })}
        />
      </p>
    </div>
  );
}
