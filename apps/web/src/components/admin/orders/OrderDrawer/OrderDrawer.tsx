"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Drawer } from "@/components/ui/Drawer";
import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";

import { DrawerContent } from "./DrawerContent";
import { DrawerFooter } from "./DrawerFooter";

/** Kept mounted while closing so the slide-out can play. */
export function OrderDrawer({ orderId, onClose }: { orderId?: string; onClose: () => void }) {
  const [shown, setShown] = useState(orderId);
  if (orderId && orderId !== shown) setShown(orderId);

  const number = useQuery({
    queryKey: adminKeys.order(shown ?? ""),
    queryFn: ({ signal }) => endpoint("admin.orders.get", { params: { id: shown! }, signal }),
    enabled: Boolean(shown),
    select: (order) => order.number,
  }).data;

  return (
    <Drawer
      open={Boolean(orderId)}
      onClose={onClose}
      title={<span className="font-mono">{number ?? "Order"}</span>}
      footer={shown ? <DrawerFooter orderId={shown} /> : undefined}
    >
      {shown && <DrawerContent orderId={shown} />}
    </Drawer>
  );
}
