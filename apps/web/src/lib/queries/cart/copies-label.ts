import type { TFunction } from "@/i18n/messages/messages.types";

export function copiesLabel(t: TFunction, count: number) {
  return t(count === 1 ? "common.copies.one" : "common.copies.other", { count });
}
