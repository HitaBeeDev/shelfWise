import type { SearchConstraint } from "@shelfwise/shared";

export function searchHref(q: string, ignored: SearchConstraint[]) {
  const params = new URLSearchParams({ q });
  if (ignored.length > 0) params.set("ignore", ignored.join(","));
  return `/search?${params.toString()}`;
}
