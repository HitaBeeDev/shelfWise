import type { SavedAddress } from "@shelfwise/shared";

import { AddressBlock } from "@/components/shop/AddressBlock";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { AddressCardActions, type AddressCardActionsProps } from "./AddressCardActions";
import { AddressSavedNote } from "./AddressSavedNote";

interface AddressCardProps extends AddressCardActionsProps {
  address: SavedAddress;
  arrived: boolean;
  leaving: boolean;
  showSavedNote: boolean;
}

export function AddressCard({
  address,
  arrived,
  leaving,
  showSavedNote,
  ...actions
}: AddressCardProps) {
  const t = useT();
  return (
    <li
      data-id={address.id}
      data-st-in={arrived ? "" : undefined}
      data-st-out={leaving ? "" : undefined}
      inert={leaving}
      className="flex flex-col border border-line p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 font-medium [overflow-wrap:anywhere]">
          {address.label ?? t("addresses.address")}
        </h3>
        <span
          aria-hidden={!address.isDefault}
          className={cn(
            "shrink-0 border border-ink/30 px-1.5 py-0.5 text-[0.6875rem] font-semibold tracking-[0.08em] uppercase",
            "transition-opacity duration-180 ease-page motion-reduce:transition-none",
            address.isDefault ? "opacity-100" : "opacity-0",
          )}
        >
          {t("addresses.default")}
        </span>
      </div>
      <AddressBlock address={address} className="mt-3 text-sm leading-relaxed" />
      {showSavedNote && <AddressSavedNote />}
      <div className="mt-auto pt-5">
        <AddressCardActions address={address} {...actions} />
      </div>
    </li>
  );
}
