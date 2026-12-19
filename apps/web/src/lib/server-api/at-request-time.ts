import { connection } from "next/server";

import { STANDALONE } from "@/lib/env";

/**
 * Keeps an API read out of `next build`, which must not depend on the API being up. The
 * hosted demo's catalog is a file, so its pages are built once and served as they are.
 */
export async function atRequestTime(): Promise<void> {
  if (!STANDALONE) await connection();
}
