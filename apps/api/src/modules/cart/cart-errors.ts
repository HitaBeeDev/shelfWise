import { fieldError } from "../../common/field-error.js";

export const NO_SUCH_BOOK = "No book with that id.";
export const NO_SUCH_LINE = "That book is no longer in your cart.";
export const SOLD_OUT = "This book is sold out.";
export const SAVED_SOLD_OUT = "This book is sold out, so it stays saved for later.";
export const SAVED_LINE = "Move it back to your cart first.";

/** Field errors so the cart shows it next to the quantity. */
export function quantityConflict(message: string) {
  return fieldError(409, "quantity", message);
}
