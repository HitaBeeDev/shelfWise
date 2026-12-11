"use client";

import { OrderDrawer } from "../OrderDrawer/OrderDrawer";
import { Filters } from "./Filters";
import { OrdersTable } from "./OrdersTable";
import { useOrdersUrl } from "./use-orders-url";

export function AdminOrders() {
  const { view, set } = useOrdersUrl();
  return (
    <div className="grid gap-6">
      <Filters />
      <OrdersTable />
      <OrderDrawer orderId={view.orderId} onClose={() => set({ order: undefined })} />
    </div>
  );
}
