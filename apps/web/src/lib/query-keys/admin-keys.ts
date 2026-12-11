import type {
  AdminBookListQueryInput,
  AdminOrderListQueryInput,
  EndpointQuery,
} from "@shelfwise/shared";

export const adminKeys = {
  all: ["admin"] as const,
  kpis: () => [...adminKeys.all, "kpis"] as const,
  orders: (filters: AdminOrderListQueryInput = {}) =>
    [...adminKeys.all, "orders", filters] as const,
  order: (id: string) => [...adminKeys.all, "order", id] as const,
  books: (filters: AdminBookListQueryInput = {}) => [...adminKeys.all, "books", filters] as const,
  book: (id: string) => [...adminKeys.all, "book", id] as const,
  inventory: (filters: EndpointQuery<"admin.inventory.list"> = {}) =>
    [...adminKeys.all, "inventory", filters] as const,
  customers: (filters: EndpointQuery<"admin.customers.list"> = {}) =>
    [...adminKeys.all, "customers", filters] as const,
  searchInsights: (days: number) => [...adminKeys.all, "search-insights", days] as const,
  collections: () => [...adminKeys.all, "collections"] as const,
  collection: (id: string) => [...adminKeys.collections(), id] as const,
};
