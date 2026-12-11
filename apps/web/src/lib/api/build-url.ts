import type { z } from "zod";

import { API_BASE_URL } from "@/lib/env";

import { ApiRequestOptions } from "./api.types";

export function buildUrl(path: string, query?: ApiRequestOptions<z.ZodType>["query"]): string {
  const url = new URL(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`);
  for (const [key, raw] of Object.entries(query ?? {})) {
    const values = Array.isArray(raw) ? raw : [raw];
    for (const value of values) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.append(key, String(value));
    }
  }
  return url.toString();
}
