import { type GiftOptions, giftOptionsSchema } from "@shelfwise/shared";

import { getT } from "@/i18n/messages/get-t";

/**
 * Same schema as the API, so problems show before anything is sent.
 */
export function giftFromMessage(
  message: string,
): { ok: true; gift: GiftOptions } | { ok: false; error: string } {
  const parsed = giftOptionsSchema.safeParse({ message: message.trim() || null });
  return parsed.success
    ? { ok: true, gift: parsed.data }
    : { ok: false, error: parsed.error.issues[0]?.message ?? getT("en")("giftMessage.check") };
}
