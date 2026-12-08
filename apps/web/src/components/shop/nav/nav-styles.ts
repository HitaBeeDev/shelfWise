/**
 * A plain module because server and client components both use it.
 */
export const navItemClass =
  "flex items-baseline justify-between gap-4 rounded-none px-3 py-2 text-sm text-ink transition-colors duration-(--motion-fast) ease-page hover:bg-lime focus-visible:bg-lime focus-visible:outline-2 focus-visible:outline-ring";

/**
 * In a plain module so the server nav gets the string too: from a "use client" file a
 * server component would receive a client reference, not the classes.
 */
export const navItemIndicator = [
  "relative flex h-11 items-center rounded-none px-2 text-[0.9375rem] font-semibold whitespace-nowrap text-ink lg:px-3",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
  "after:absolute after:inset-x-2 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-vermilion lg:after:inset-x-3",
  "after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)]",
  "hover:after:scale-x-100 aria-expanded:after:scale-x-100 aria-[current=page]:after:scale-x-100",
].join(" ");
