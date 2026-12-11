"use client";

import type { WishlistItem } from "@shelfwise/shared";

import { T } from "@/i18n/client/T";

export function FormatLine({ item }: { item: WishlistItem }) {
  return item.anyFormat ? <T k="wishPage.anyFormat" /> : <T k={`format.${item.book.format}`} />;
}
