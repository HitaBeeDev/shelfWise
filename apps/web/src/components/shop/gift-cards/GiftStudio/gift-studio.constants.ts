import { giftCardPurchaseInputSchema } from "@shelfwise/shared";

import type { Details, Stage } from "./GiftStudio.types";

export const detailsSchema = giftCardPurchaseInputSchema.omit({ payment: true });

/** What each step checks before the next one opens. */
export const STAGE_FIELDS: Record<Stage, (keyof Details)[]> = {
  1: ["amountCents", "design"],
  2: ["recipientName", "recipientEmail", "senderName", "purchaserEmail", "message"],
  3: ["deliverOn"],
};

export const FIELD_CLASSES =
  "h-12 w-full rounded-none border border-[#171714]/45 bg-[#fbfaf5] px-3.5 text-[0.9375rem] pointer-coarse:text-base text-[#171714] placeholder:text-[#171714]/45 transition-[border-color,box-shadow] duration-[180ms] focus-visible:border-[#171714] focus-visible:shadow-[inset_0_-2px_0_#171714] focus-visible:outline-none aria-invalid:border-[#b3301f] aria-invalid:shadow-[inset_0_-2px_0_#b3301f] disabled:opacity-60";
