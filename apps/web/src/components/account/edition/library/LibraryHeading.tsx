"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

export function LibraryHeading({ empty }: { empty: boolean }) {
  const t = useT();
  return (
    <h2
      id="ed-library-title"
      className={cn(
        empty
          ? "text-[clamp(2.375rem,1.4rem+2.8vw,3.625rem)]"
          : "text-[clamp(2rem,1.4rem+1.6vw,2.75rem)]",
        // After the size: tailwind-merge drops a line height that comes before one.
        "leading-[0.86] tracking-[-0.045em]",
      )}
    >
      <span className="block font-black uppercase">
        {t(empty ? "edition.library.emptyLine1" : "edition.library.line1")}
      </span>
      <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
        {t(empty ? "edition.library.emptyLine2" : "edition.library.line2")}
        <span className="text-vermilion">.</span>
      </em>
    </h2>
  );
}
