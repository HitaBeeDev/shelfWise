import { type OrderStatus } from "@shelfwise/shared";

/** "My orders" filters, as they live in the URL. */
export interface OrderFilters {
  q?: string;
  status?: OrderStatus;
  from?: string;
  to?: string;
}
