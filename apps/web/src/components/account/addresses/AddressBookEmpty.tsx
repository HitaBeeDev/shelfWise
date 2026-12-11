import { useT } from "@/i18n/client/use-t";

export function AddressBookEmpty() {
  const t = useT();
  return (
    <div data-st-in="" className="grid justify-items-start gap-1 py-6">
      <p className="text-lg font-medium">{t("addresses.empty")}</p>
      <p className="text-ink-muted">{t("addresses.emptyHint")}</p>
      <p className="mt-3 text-xs text-ink-muted">{t("addresses.demoNote")}</p>
    </div>
  );
}
