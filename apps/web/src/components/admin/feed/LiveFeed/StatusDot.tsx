"use client";

import type { OrderFeedStatus } from "@/lib/use-order-feed/order-feed.types";
import { cn } from "@/lib/utils";

import { STATUS } from "./LiveFeed.constants";

export function StatusDot({ status }: { status: OrderFeedStatus }) {
  return <span aria-hidden className={cn("size-2 shrink-0 rounded-full", STATUS[status].dot)} />;
}
