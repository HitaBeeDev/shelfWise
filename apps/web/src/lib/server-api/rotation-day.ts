import { cacheLife } from "next/cache";

import { berlinDay } from "@/lib/berlin-day";
import { STANDALONE } from "@/lib/env";

// "use cache" functions must be async.
// eslint-disable-next-line @typescript-eslint/require-await
async function buildDay(): Promise<number> {
  "use cache";
  cacheLife("max");
  return berlinDay();
}

/** The day a daily pick turns on. The hosted demo's pages are built once: the build's day. */
export const rotationDay = async () => (STANDALONE ? buildDay() : berlinDay());
