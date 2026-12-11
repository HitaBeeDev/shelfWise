import { type SearchConstraint } from "@shelfwise/shared";

export function pageHref(q: string, ignored: SearchConstraint[], page: number) {
  const params = new URLSearchParams({ q });
  if (ignored.length > 0) params.set("ignore", ignored.join(","));
  if (page > 1) params.set("page", String(page));
  return `/search?${params.toString()}`;
}
