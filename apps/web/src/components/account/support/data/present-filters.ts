import type { SupportStatus } from "../inbox.types";
import { INBOX_FILTERS } from "../inbox-filters";

/** Only statuses that occur are offered as filters. */
export function presentFilters(requests: readonly { status: SupportStatus }[]) {
  return INBOX_FILTERS.filter(
    (filter) =>
      filter.value === "ALL" || requests.some((request) => request.status === filter.value),
  );
}
