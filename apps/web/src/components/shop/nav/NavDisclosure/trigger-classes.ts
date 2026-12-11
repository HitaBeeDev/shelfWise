import { cn } from "@/lib/utils";

export function triggerClasses(paper: boolean, className: string | undefined) {
  return cn(
    "group/menu flex h-11 items-center gap-1 px-2 text-sm font-medium text-ink",
    paper
      ? [
          "relative rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink data-pointer:outline-none",
          "after:absolute after:inset-x-2 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-vermilion",
          "after:transition-transform after:duration-200 after:ease-page motion-reduce:after:transition-none",
          "hover:after:scale-x-100 aria-expanded:after:scale-x-100",
        ]
      : [
          "rounded-sm transition-colors duration-150 hover:bg-surface-sunken",
          "focus-visible:outline-2 focus-visible:outline-ring aria-expanded:bg-surface-sunken",
        ],
    className,
  );
}
