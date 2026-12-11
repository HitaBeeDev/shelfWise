"use client";

import { type ComponentProps, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Input } from "./Input";

/**
 * Show/hide instead of a "repeat password" field.
 */
export function PasswordInput({
  className,
  inputClassName,
  ...props
}: Omit<ComponentProps<"input">, "type"> & {
  /** Classes for the field itself (`className` goes on the wrapper). */
  inputClassName?: string;
}) {
  const [visible, setVisible] = useState(false);
  const t = useT();
  return (
    <div className={cn("relative", className)}>
      <Input
        type={visible ? "text" : "password"}
        // Shown as text, a browser spellchecker could send the password to a service.
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        className={cn("pr-16", inputClassName)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-label={t(visible ? "ui.hidePassword" : "ui.showPassword")}
        className="absolute inset-y-1 right-1 rounded-xs px-2 text-xs font-medium text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span
          key={String(visible)}
          className="block transition-opacity duration-[140ms] ease-page motion-reduce:transition-none starting:opacity-0"
        >
          {t(visible ? "common.hide" : "common.show")}
        </span>
      </button>
    </div>
  );
}
