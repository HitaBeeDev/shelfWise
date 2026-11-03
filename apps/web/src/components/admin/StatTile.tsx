import type { ReactNode } from "react";

import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

/** One headline number in a `<dl>`: label, value, optional detail line. */
export function StatTile({
  label,
  value,
  detail,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  tone?: "default" | "warning";
}) {
  return (
    <Card className={cn("grid content-start gap-1", tone === "warning" && "border-warning/40")}>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd
        className={cn(
          "font-serif text-3xl font-semibold tracking-tight tabular-nums",
          tone === "warning" && "text-warning",
        )}
      >
        {value}
      </dd>
      {detail && <dd className="text-sm text-ink-muted">{detail}</dd>}
    </Card>
  );
}
