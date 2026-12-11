"use client";

import { useT } from "@/i18n/client/use-t";

import type { Details, Errors } from "./GiftStudio.types";
import { MessageField } from "./MessageField";
import { TextField } from "./TextField";

interface RecipientFieldsProps {
  details: Details;
  errors: Errors;
  fieldId: (key: keyof Details) => string;
  onChange: (key: keyof Details, value: string) => void;
}

export function RecipientFields({ details, errors, fieldId, onChange }: RecipientFieldsProps) {
  const t = useT();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField
        id={fieldId("recipientName")}
        label={t("giftShop.recipientName")}
        error={errors.recipientName}
        value={details.recipientName}
        onChange={(value) => onChange("recipientName", value)}
        input={{ autoComplete: "off" }}
      />
      <TextField
        id={fieldId("recipientEmail")}
        label={t("giftShop.recipientEmail")}
        error={errors.recipientEmail}
        value={details.recipientEmail}
        onChange={(value) => onChange("recipientEmail", value)}
        input={{ type: "email", autoComplete: "off", spellCheck: false }}
      />
      <TextField
        id={fieldId("senderName")}
        label={t("giftShop.from")}
        error={errors.senderName}
        value={details.senderName}
        onChange={(value) => onChange("senderName", value)}
        input={{ autoComplete: "name" }}
      />
      <TextField
        id={fieldId("purchaserEmail")}
        label={t("giftShop.yourEmail")}
        error={errors.purchaserEmail}
        value={details.purchaserEmail}
        onChange={(value) => onChange("purchaserEmail", value)}
        input={{ type: "email", autoComplete: "email", spellCheck: false }}
      />
      <MessageField
        id={fieldId("message")}
        value={details.message}
        error={errors.message}
        onChange={(value) => onChange("message", value)}
      />
    </div>
  );
}
