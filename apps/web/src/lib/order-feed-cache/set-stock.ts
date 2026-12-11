import { type EndpointResponse } from "@shelfwise/shared";
import type { QueryClient } from "@tanstack/react-query";

import { adminKeys } from "../query-keys/admin-keys";
import { InventoryList } from "./order-feed-cache.types";

export type BookList = EndpointResponse<"admin.books.list">;

export function setStock(qc: QueryClient, productId: string, stock: number) {
  const patch = <T extends { items: { id: string; stock: number }[] }>(prefix: string) => {
    for (const [key, data] of qc.getQueriesData<T>({ queryKey: [...adminKeys.all, prefix] })) {
      if (!data?.items.some((r) => r.id === productId)) continue;
      qc.setQueryData<T>(key, {
        ...data,
        items: data.items.map((r) => (r.id === productId ? { ...r, stock } : r)),
      });
    }
  };
  patch<InventoryList>("inventory");
  patch<BookList>("books");
  qc.setQueryData<{ stock: number }>(adminKeys.book(productId), (book) =>
    book ? { ...book, stock } : book,
  );
}
