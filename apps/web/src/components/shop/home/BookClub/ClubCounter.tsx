import { pad2 } from "@/lib/pad2";
import { cn } from "@/lib/utils";

interface ClubCounterProps {
  index: number;
  leaving: number | null;
  turned: boolean;
  total: number;
}

/** The old number slides up and out while the new one slides in under it. */
export function ClubCounter({ index, leaving, turned, total }: ClubCounterProps) {
  return (
    <span
      aria-hidden
      className="relative grid h-5 shrink-0 overflow-hidden text-sm font-black whitespace-nowrap tabular-nums"
    >
      <span className="flex">
        <span className="relative inline-grid w-[2ch]">
          {leaving !== null && (
            <span
              key={`out-${leaving}-${index}`}
              className="col-start-1 row-start-1 -translate-y-2 opacity-0 transition-[translate,opacity] duration-200 ease-page starting:translate-y-0 starting:opacity-100"
            >
              {pad2(leaving + 1)}
            </span>
          )}
          <span
            key={index}
            className={cn(
              "col-start-1 row-start-1",
              turned &&
                "transition-[translate,opacity] duration-200 ease-page starting:translate-y-2 starting:opacity-0",
            )}
          >
            {pad2(index + 1)}
          </span>
        </span>
        <span className="opacity-60">&nbsp;/ {pad2(total)}</span>
      </span>
    </span>
  );
}
