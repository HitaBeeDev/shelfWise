import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The danger tone only colours the title. */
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
