import type { SavedAddress } from "@shelfwise/shared";
import type { RefObject } from "react";

import type { Shown } from "../settings/presence/shown.types";
import { AddressCard } from "./AddressCard";
import type { AddressCardActionsProps } from "./AddressCardActions";

interface AddressListProps extends AddressCardActionsProps {
  shown: Shown<SavedAddress>[];
  arrived: ReadonlySet<string>;
  listRef: RefObject<HTMLUListElement | null>;
  noteId: string | null;
}

export function AddressList({ shown, arrived, listRef, noteId, ...actions }: AddressListProps) {
  return (
    <ul ref={listRef} className="relative grid gap-4 py-6 md:grid-cols-2">
      {shown.map(({ item, leaving }) => (
        <AddressCard
          key={item.id}
          address={item}
          arrived={arrived.has(item.id)}
          leaving={leaving}
          showSavedNote={noteId === item.id}
          {...actions}
        />
      ))}
    </ul>
  );
}
