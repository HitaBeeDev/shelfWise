"use client";

import { type Order, type UpdateOrderStatusInput } from "@shelfwise/shared";

export interface ActionProps {
  order: Order;
  onSubmit: (input: UpdateOrderStatusInput) => void;
  pending: boolean;
}
