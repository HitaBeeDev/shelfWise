import type { Shown } from "./shown.types";

export function arrivedIds(
  previous: readonly Shown<{ id: string }>[],
  next: readonly { id: string }[],
): ReadonlySet<string> {
  const before = new Set(previous.map((shown) => shown.item.id));
  return new Set(next.filter((item) => !before.has(item.id)).map((item) => item.id));
}
