import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const variants = {
  default: "border border-line bg-surface shadow-sm",
  sunken: "bg-surface-sunken",
  outline: "border border-line bg-transparent",
} as const;

const paddings = {
  none: "",
  sm: "p-3",
  md: "p-5",
  lg: "p-8",
} as const;

interface CardProps extends ComponentProps<"div"> {
  variant?: keyof typeof variants;
  padding?: keyof typeof paddings;
}

export function Card({ variant = "default", padding = "md", className, ...props }: CardProps) {
  return (
    <div className={cn("rounded-md", variants[variant], paddings[padding], className)} {...props} />
  );
}
