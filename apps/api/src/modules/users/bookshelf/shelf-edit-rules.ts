import { BadRequestException } from "@nestjs/common";
import type { ShelfUpdateInput } from "@shelfwise/shared";

import { OTHER_TITLE, SHOP_FIELDS } from "./shelf-errors.js";

/**
 * A shop book's title, author, ISBN and pages come from the shop; a book from elsewhere
 * can't become a shop edition.
 */
export function assertEditable(fromShop: boolean, input: ShelfUpdateInput): void {
  if (fromShop) {
    const shopField =
      input.title !== undefined ||
      input.author !== undefined ||
      input.isbn !== undefined ||
      input.pages !== undefined;
    if (shopField) throw new BadRequestException(SHOP_FIELDS);
  } else if (input.productId !== undefined) {
    throw new BadRequestException(OTHER_TITLE);
  }
}

/** The page count progress is checked against after this change. */
export function pagesAfter(
  fromShop: boolean,
  input: ShelfUpdateInput,
  current: { pages: number | null; shopPages: number | null },
  editionPages: number | null,
): number | null {
  if (fromShop) return editionPages ?? current.shopPages;
  return input.pages === undefined ? current.pages : input.pages;
}
