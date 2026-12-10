import {
  type SavedAddress,
  type SavedAddressInput,
  savedAddressInputSchema,
} from "@shelfwise/shared";

import { applyServerErrors, collectPaths, useZodForm } from "@/lib/forms";

import { addressFormValues } from "./addressFormValues";

interface UseAddressFormOptions {
  initial?: SavedAddress;
  onSubmit: (body: SavedAddressInput) => Promise<unknown>;
  onSaved: () => void;
}

export function useAddressForm({ initial, onSubmit, onSaved }: UseAddressFormOptions) {
  const form = useZodForm(savedAddressInputSchema, { defaultValues: addressFormValues(initial) });
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      onSaved();
    } catch (error) {
      applyServerErrors(error, form.setError, collectPaths(form.getValues()));
    }
  });
  return { form, submit, saving: form.formState.isSubmitting };
}
