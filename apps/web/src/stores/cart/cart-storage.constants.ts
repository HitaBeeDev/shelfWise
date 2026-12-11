import { STORAGE_KEYS } from "@/lib/storage-keys";

/** Bump when the stored shape changes; older copies are dropped, never migrated. */
export const CART_STORAGE_VERSION = 2; // 2: lines have gift options
export const CART_STORAGE_KEY = STORAGE_KEYS.cart;
