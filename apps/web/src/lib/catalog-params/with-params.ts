import { firstParam } from "@/lib/first-param";

import { CatalogSearchParams } from "./catalog-params.types";

/** The same URL with some params changed (`undefined` removes one). */
export function withParams(
  pathname: string,
  current: URLSearchParams | CatalogSearchParams,
  changes: Record<string, string | undefined>,
): string {
  const next = new URLSearchParams();
  const entries =
    current instanceof URLSearchParams
      ? [...current.entries()]
      : Object.entries(current).flatMap(([k, v]) => {
          const value = firstParam(v);
          return value === undefined ? [] : [[k, value] as [string, string]];
        });
  for (const [key, value] of entries) next.set(key, value);
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === "") next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}
