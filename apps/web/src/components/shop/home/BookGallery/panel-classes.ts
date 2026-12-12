import { cn } from "@/lib/utils";

export function panelClasses(on: boolean) {
  return cn(
    "group/panel relative flex h-[25rem] w-[84vw] max-w-[27rem] shrink-0 snap-start flex-col overflow-hidden max-[22.5rem]:w-[92vw] sm:h-[26rem]",
    "lg:h-auto lg:w-auto lg:max-w-none lg:min-w-0 lg:shrink lg:basis-0",
    "transition-[flex-grow,background-color,color] delay-[0ms,50ms,50ms] duration-[var(--motion-layout),var(--motion-tone),var(--motion-tone)] ease-page",
    // Phones and tablets: every panel open, in its deep colour.
    "bg-(--deep) text-paper",
    !on &&
      "lg:cursor-pointer lg:bg-(--soft) lg:text-ink lg:hover:bg-[color-mix(in_srgb,var(--soft),var(--deep)_14%)] lg:hover:delay-0 lg:hover:duration-(--motion-standard) lg:has-focus-visible:bg-[color-mix(in_srgb,var(--soft),var(--deep)_14%)]",
  );
}
