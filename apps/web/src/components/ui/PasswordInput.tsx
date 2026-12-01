"use client";

import { type ComponentProps, useState } from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { Input } from "./Input";

/** Password field with show/hide (instead of a "repeat password" field). */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  const t = useT();
  return (
    <div className={cn("relative", className)}>
      <Input
        type={visible ? "text" : "password"}
        // Shown as text, the browser mustn't spellcheck, capitalise or correct it (that
        // would send the password to a spellcheck service, or change what's typed).
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        className="pr-16"
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-label={t(visible ? "ui.hidePassword" : "ui.showPassword")}
        className="absolute inset-y-1 right-1 rounded-xs px-2 text-xs font-medium text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        {t(visible ? "common.hide" : "common.show")}
      </button>
    </div>
  );
}
