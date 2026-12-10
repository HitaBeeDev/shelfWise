import type { SavedAddress } from "@shelfwise/shared";
import { useState } from "react";

import type { AddressFormState } from "./address-book.types";

export function useAddressFormState() {
  const [form, setForm] = useState<AddressFormState>({ key: 0, open: false });
  return {
    form,
    openForm: (address?: SavedAddress) => setForm((f) => ({ key: f.key + 1, open: true, address })),
    closeForm: () => setForm((f) => ({ ...f, open: false })),
  };
}
