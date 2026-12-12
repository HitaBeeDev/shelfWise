import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-accent text-accent-ink shadow-sm hover:bg-accent-hover",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-sunken",
  ghost: "text-ink hover:bg-surface-sunken",
  danger: "bg-danger text-paper shadow-sm hover:opacity-90",
  link: "h-auto px-0 text-accent underline-offset-4 hover:underline",
} as const;

const sizes = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-sm",
  // Long (German) labels wrap on phones instead of widening the page.
  lg: "h-12 gap-2 px-6 text-base max-sm:h-auto max-sm:min-h-12 max-sm:py-2 max-sm:text-center max-sm:whitespace-normal",
  icon: "size-10 p-0",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

/** Shared with links styled as buttons (`<Link className={buttonClasses(...)}>`). */
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-sm font-medium whitespace-nowrap",
    "transition-[background-color,opacity,color,scale] duration-150 ease-page select-none",
    "active:scale-[0.97] motion-reduce:active:scale-100",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    sizes[size],
    variants[variant],
    className,
  );
}
