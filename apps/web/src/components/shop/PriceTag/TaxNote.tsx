import { T } from "@/i18n/client/T";
import { cn } from "@/lib/utils";

/**
 */
export function TaxNote({ className }: { className?: string }) {
  return (
    <span className={cn("text-note text-ink-muted", className)}>
      <T k="vat.included" /> · <T k="vat.plusShipping" />
    </span>
  );
}
