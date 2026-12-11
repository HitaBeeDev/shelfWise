import type { SavedAddress } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

const LINK =
  "text-ink underline decoration-ink/30 underline-offset-4 transition-[text-decoration-color,opacity] duration-(--motion-fast) hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50";

export interface AddressCardActionsProps {
  settingDefault: string | null;
  onEdit: (address: SavedAddress) => void;
  onMakeDefault: (address: SavedAddress) => void;
  onRemove: (address: SavedAddress) => void;
}

export function AddressCardActions({
  address,
  settingDefault,
  onEdit,
  onMakeDefault,
  onRemove,
}: AddressCardActionsProps & { address: SavedAddress }) {
  const t = useT();
  const name = address.label ?? address.line1;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3 text-sm">
      <button type="button" onClick={() => onEdit(address)} className={LINK}>
        {t("common.edit")}
        <span className="sr-only"> {name}</span>
      </button>
      {!address.isDefault && (
        <button
          type="button"
          disabled={settingDefault !== null}
          aria-busy={settingDefault === address.id || undefined}
          onClick={() => onMakeDefault(address)}
          className={LINK}
        >
          {settingDefault === address.id
            ? t("addresses.settingDefault")
            : t("addresses.makeDefault")}
          <span className="sr-only"> {name}</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => onRemove(address)}
        className="ml-auto text-ink-muted underline-offset-4 transition-colors duration-(--motion-fast) hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {t("common.remove")}
        <span className="sr-only"> {name}</span>
      </button>
    </div>
  );
}
