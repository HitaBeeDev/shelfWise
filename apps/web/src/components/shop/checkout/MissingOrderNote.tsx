import { T } from "@/i18n/client";

export function MissingOrderNote() {
  return (
    <p className="text-ink-muted">
      <T k="payPage.noOrder" />
    </p>
  );
}
