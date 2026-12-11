import { type SharedWishlist } from "@shelfwise/shared";
import { connection } from "next/server";

import { serverGet } from "./server-get";

/**
 * A wishlist shared by link, or null. Not cached: turning sharing off
 * must stop the link at once, and the list shows live stock.
 */
export async function getSharedWishlist(token: string) {
  await connection();
  return serverGet<SharedWishlist>("wishlists.shared", { token });
}
