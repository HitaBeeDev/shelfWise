import type { MessageKey } from "@/i18n/messages/messages.types";

import type { AddressFormState, RemovingState, SavedAddressMutations } from "./address-book.types";
import { AddressFormDialog } from "./AddressFormDialog";
import { RemoveAddressDialog } from "./RemoveAddressDialog";

interface AddressBookDialogsProps extends SavedAddressMutations {
  form: AddressFormState;
  closeForm: () => void;
  removing: RemovingState;
  closeRemoving: () => void;
  addressCount: number;
  showNote: (id: string) => void;
  announce: (key: MessageKey) => void;
  focusAddButton: () => void;
}

export function AddressBookDialogs({
  add,
  update,
  remove,
  form,
  removing,
  ...p
}: AddressBookDialogsProps) {
  return (
    <>
      <AddressFormDialog
        key={form.key}
        open={form.open}
        initial={form.address}
        offerDefault={!form.address && p.addressCount > 0}
        onClose={p.closeForm}
        onSubmit={({ isDefault, ...body }) =>
          form.address
            ? update.mutateAsync({
                id: form.address.id,
                body: { ...body, line2: body.line2 ?? "", label: body.label ?? "" },
              })
            : add.mutateAsync({ ...body, isDefault })
        }
        onSaved={() => {
          p.closeForm();
          if (form.address) {
            p.showNote(form.address.id);
            p.announce("addresses.announce.saved");
          } else {
            p.announce("addresses.announce.added");
          }
        }}
      />
      <RemoveAddressDialog
        key={removing.address?.id ?? "none"}
        open={removing.open}
        address={removing.address}
        othersRemain={p.addressCount > 1}
        onClose={p.closeRemoving}
        onConfirm={async () => {
          if (!removing.address) return;
          await remove.mutateAsync(removing.address.id);
          p.closeRemoving();
          p.announce("addresses.announce.removed");
          // The card that opened the dialog is gone; focus goes to the toolbar.
          setTimeout(p.focusAddButton, 0);
        }}
      />
    </>
  );
}
