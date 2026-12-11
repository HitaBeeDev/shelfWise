"use client";

import { useContext } from "react";

import { OrderFeedContext } from "./OrderFeedProvider.constants";

export function useOrderFeedPanel() {
  const ctx = useContext(OrderFeedContext);
  if (!ctx) throw new Error("useOrderFeedPanel must be used inside <OrderFeedProvider>");
  return ctx;
}
