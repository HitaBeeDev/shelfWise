/** `current` with `changes` applied; `undefined` removes a key. Any filter change resets the page. */
export function adminOrdersHref(
  current: URLSearchParams,
  changes: Partial<Record<"status" | "from" | "to" | "q" | "page" | "order", string | undefined>>,
): string {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === "") next.delete(key);
    else next.set(key, value);
  }
  if (["status", "from", "to", "q"].some((k) => k in changes)) next.delete("page");
  if (next.get("page") === "1") next.delete("page");
  const search = next.toString();
  return search ? `/admin/orders?${search}` : "/admin/orders";
}
