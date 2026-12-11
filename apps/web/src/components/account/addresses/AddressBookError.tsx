import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";

export function AddressBookError({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <div className="py-6">
      <ErrorState title={t("addresses.error")} onRetry={onRetry} />
    </div>
  );
}
