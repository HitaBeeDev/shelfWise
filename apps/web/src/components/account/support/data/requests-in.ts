import type { InboxFilter, SupportStatus } from "../inbox.types";

export function requestsIn<T extends { status: SupportStatus }>(
  requests: readonly T[],
  filter: InboxFilter,
): readonly T[] {
  return filter === "ALL" ? requests : requests.filter((request) => request.status === filter);
}
