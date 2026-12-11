import { cn } from "@/lib/utils";

export function dialogClasses(form: boolean) {
  return cn(
    "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain",
    form ? "max-w-[540px]" : "max-w-md",
    "rounded-none border border-ink bg-paper p-0 text-ink outline-none",
    "shadow-[0_18px_40px_-24px_rgb(23_23_20/0.35)]",
    "opacity-0 open:opacity-100 starting:open:translate-y-2 starting:open:scale-[0.985] starting:open:opacity-0",
    "transition-[translate,scale,opacity,display,overlay] transition-discrete duration-150 ease-page open:duration-240",
    form ? "backdrop:bg-[#171714]/30" : "backdrop:bg-[#171714]/35",
    "backdrop:opacity-0 open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
    "backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-150 open:backdrop:duration-180",
    "motion-reduce:transition-none motion-reduce:backdrop:transition-none",
  );
}
