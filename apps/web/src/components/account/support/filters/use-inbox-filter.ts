"use client";

import type { SupportRequest } from "@shelfwise/shared";
import { useState } from "react";

import { presentFilters } from "../data/present-filters";
import { requestsIn } from "../data/requests-in";
import type { InboxFilter } from "../inbox.types";

export function useInboxFilter(requests: readonly SupportRequest[]) {
  const [filter, setFilter] = useState<InboxFilter>("ALL");
  const present = presentFilters(requests);
  const active = present.some((option) => option.value === filter) ? filter : "ALL";
  return { present, active, visible: requestsIn(requests, active), setFilter };
}
