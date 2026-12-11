import type { ShelfEntry } from "@shelfwise/shared";

import { toneForBook } from "@/components/shop/home/gallery-tones/tone-for-book";

export const toneOf = (e: ShelfEntry) => toneForBook(e.book?.id ?? e.id);
