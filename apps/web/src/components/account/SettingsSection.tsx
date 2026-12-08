import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * ★ One section of Settings, flat: on a thin rule, its title and one line of context on
 * the left (30%), its rows and controls on the right (70%); stacked on phones. The
 * danger tone only colours the title.
 */
export function SettingsSection({
  id,
  title,
  description,
  children,
  tone = "default",
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-10 gap-y-3 border-b border-line py-6 md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]"
    >
      <div className="grid content-start gap-1">
        <h2 id={id} className={cn("font-medium", tone === "danger" && "text-danger")}>
          {title}
        </h2>
        {description && <p className="max-w-xs text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="grid min-w-0 content-start gap-4">{children}</div>
    </section>
  );
}

/** One line inside a section: a label and its value or state, the action on the right. */
export function SettingsLine({
  label,
  children,
  action,
}: {
  label: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-1 border-b border-line pb-4 last:border-0 last:pb-0">
      <div className="grid min-w-0 gap-0.5">
        <p className="text-sm text-ink-muted">{label}</p>
        <div className="text-[0.9375rem]">{children}</div>
      </div>
      {action && <div className="flex items-center">{action}</div>}
    </div>
  );
}
