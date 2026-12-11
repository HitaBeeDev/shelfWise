import { SAVED_ADDRESSES_MAX } from "@shelfwise/shared";
import type { Ref } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useT } from "@/i18n/client/use-t";

interface AddressBookToolbarProps {
  headingId: string;
  count: number;
  loaded: boolean;
  onAdd: () => void;
  addButtonRef: Ref<HTMLButtonElement>;
}

export function AddressBookToolbar({
  headingId,
  count,
  loaded,
  onAdd,
  addButtonRef,
}: AddressBookToolbarProps) {
  const t = useT();
  const full = count >= SAVED_ADDRESSES_MAX;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-ink pb-3">
        <h2 id={headingId} className="flex items-baseline gap-2 text-base font-medium">
          {t("addresses.saved")}
          {count > 0 && (
            <span className="text-ink-muted tabular-nums">{String(count).padStart(2, "0")}</span>
          )}
        </h2>
        <button
          ref={addButtonRef}
          type="button"
          disabled={full || !loaded}
          onClick={onAdd}
          className={squareButton("ink")}
        >
          <span aria-hidden>+</span>
          {t("addresses.add")}
        </button>
      </div>
      {full && (
        <p className="pt-3 text-sm text-ink-muted">
          {t("addresses.full", { max: SAVED_ADDRESSES_MAX })}
        </p>
      )}
    </>
  );
}
