import { type EndpointResponse } from "@shelfwise/shared";

/**
 * Applies live admin events to the TanStack Query cache with `setQueryData`, so open
 * tables and the dashboard update in place. Nothing here refetches a whole list: a new
 * order costs at most one request (its detail, for the email the event doesn't carry);
 * anything that can't be patched exactly is only marked stale (`refetchType: "none"`)
 * and reloads the next time someone looks at it.
 */

export type OrderList = EndpointResponse<"admin.orders.list">;

export type InventoryList = EndpointResponse<"admin.inventory.list">;
