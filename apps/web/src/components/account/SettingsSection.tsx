import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** One block of the settings page: heading, a line of context, the form. */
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
      className={cn(
        "grid gap-4 rounded-md border p-5 sm:grid-cols-[14rem_1fr] sm:gap-8",
        tone === "danger" ? "border-danger/40" : "border-line bg-surface",
      )}
    >
      <div className="grid content-start gap-1">
        <h2 id={id} className={cn("font-serif text-xl", tone === "danger" && "text-danger")}>
          {title}
        </h2>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="grid content-start gap-4">{children}</div>
    </section>
  );
}
