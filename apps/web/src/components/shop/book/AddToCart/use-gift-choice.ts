"use client";

import type { GiftOptions } from "@shelfwise/shared";
import { useState } from "react";

import { giftFromMessage } from "@/components/shop/gift/GiftMessageField/gift-from-message";

/** The gift box's state; `take` gives the gift to add, or false when the message is wrong. */
export function useGiftChoice() {
  const [isGift, setIsGift] = useState(false);
  const [message, setMessageText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const setMessage = (value: string) => {
    setMessageText(value);
    setError(null);
  };

  const take = (): GiftOptions | undefined | false => {
    // Not ticked: no gift field at all, so a line already wrapped in the cart stays wrapped.
    if (!isGift) return undefined;
    const result = giftFromMessage(message);
    if (result.ok) return result.gift;
    setOpen(true); // the message is inside: show what's wrong with it
    setError(result.error);
    return false;
  };

  return { isGift, setIsGift, message, setMessage, error, open, setOpen, take };
}
