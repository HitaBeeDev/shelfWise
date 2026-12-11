"use client";

import { DELIVERY_NOTE_MAX } from "@shelfwise/shared";

import { FormField } from "@/components/form/FormField/FormField";
import { Textarea } from "@/components/ui/Textarea";
import { useT } from "@/i18n/client/use-t";

export function DeliveryNoteField() {
  const t = useT();
  return (
    <FormField
      name="deliveryNote"
      label={t("form.deliveryNote")}
      hint={t("form.deliveryNoteHint", { max: DELIVERY_NOTE_MAX })}
    >
      {(field) => <Textarea rows={2} maxLength={DELIVERY_NOTE_MAX} {...field} />}
    </FormField>
  );
}
