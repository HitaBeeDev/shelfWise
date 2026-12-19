import { cacheLife } from "next/cache";

import { STANDALONE } from "@/lib/env";

/** How long a catalog read stays cached. The hosted demo's catalog only changes by deploy. */
export function catalogLife(profile: "hours" | "days") {
  if (STANDALONE) cacheLife("max");
  else if (profile === "days") cacheLife("days");
  else cacheLife("hours");
}
