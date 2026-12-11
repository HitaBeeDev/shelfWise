/**
 * Returning means the account has something of its own: a saved or shelved book, an order,
 * or a followed author.
 */
export function readerStage(counts: {
  saved: number;
  shelved: number;
  orders: number;
  following: number;
}): "new" | "returning" {
  return counts.saved + counts.shelved + counts.orders + counts.following > 0 ? "returning" : "new";
}
