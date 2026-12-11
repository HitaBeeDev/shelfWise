import { T } from "@/i18n/client/T";

export function MissingOrderNote() {
  return (
    <p className="text-ink-muted">
      <T k="payPage.noOrder" />
    </p>
  );
}
