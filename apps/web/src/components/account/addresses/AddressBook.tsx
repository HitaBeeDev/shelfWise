"use client";

import { useId, useRef, useState } from "react";

import { useSavedAddresses } from "@/components/account/use-saved-addresses";

import { SettingsMotion } from "../settings/presence/SettingsMotion";
import { usePresenceList } from "../settings/presence/use-presence-list";
import type { RemovingState } from "./address-book.types";
import { AddressBookDialogs } from "./AddressBookDialogs";
import { AddressBookEmpty } from "./AddressBookEmpty";
import { AddressBookError } from "./AddressBookError";
import { AddressBookSkeleton } from "./AddressBookSkeleton";
import { AddressBookToolbar } from "./AddressBookToolbar";
import { AddressList } from "./AddressList";
import { useAddressFormState } from "./useAddressFormState";
import { useAnnouncement } from "./useAnnouncement";
import { useMakeDefaultAddress } from "./useMakeDefaultAddress";
import { useSavedNote } from "./useSavedNote";

/** Every change waits for the API. Checkout reads the same query, so it follows. */
export function AddressBook() {
  const book = useSavedAddresses();
  const headingId = useId();
  const addRef = useRef<HTMLButtonElement>(null);
  const { form, openForm, closeForm } = useAddressFormState();
  const [removing, setRemoving] = useState<RemovingState>({ open: false, address: null });
  const { announcement, announce } = useAnnouncement();
  const { noteId, showNote } = useSavedNote();
  const { settingDefault, makeDefault } = useMakeDefaultAddress(book.update, () =>
    announce("addresses.announce.default"),
  );

  // Includes addresses just removed while they fade out.
  const data = book.query.data?.addresses;
  const { shown, arrived, listRef } = usePresenceList(data);
  const addresses = data ?? [];

  let body;
  if (book.query.isPending) {
    body = <AddressBookSkeleton />;
  } else if (book.query.isError && !data) {
    body = <AddressBookError onRetry={() => void book.query.refetch()} />;
  } else if (shown.length === 0) {
    body = <AddressBookEmpty />;
  } else {
    body = (
      <AddressList
        shown={shown}
        arrived={arrived}
        listRef={listRef}
        noteId={noteId}
        settingDefault={settingDefault}
        onEdit={openForm}
        onMakeDefault={(address) => void makeDefault(address)}
        onRemove={(address) => setRemoving({ open: true, address })}
      />
    );
  }

  return (
    <section aria-labelledby={headingId} className="pt-8 md:pt-10">
      <SettingsMotion />
      <AddressBookToolbar
        headingId={headingId}
        count={addresses.length}
        loaded={data !== undefined}
        onAdd={() => openForm()}
        addButtonRef={addRef}
      />
      {body}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <AddressBookDialogs
        add={book.add}
        update={book.update}
        remove={book.remove}
        form={form}
        closeForm={closeForm}
        removing={removing}
        closeRemoving={() => setRemoving((r) => ({ ...r, open: false }))}
        addressCount={addresses.length}
        showNote={showNote}
        announce={announce}
        focusAddButton={() => addRef.current?.focus()}
      />
    </section>
  );
}
