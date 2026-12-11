"use client";

import type { AdminSocketEvent } from "@shelfwise/shared";
import { useRouter } from "next/navigation";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useToast } from "@/components/ui/toast/use-toast";
import { adminOrdersHref } from "@/lib/admin-order-params/admin-orders-href";
import { playChime } from "@/lib/chime";
import { routes } from "@/lib/routes";

/** Toasts a new order or low stock; returns whether the event counts as unread. */
export function useAnnounceEvent() {
  const toast = useToast();
  const router = useRouter();

  return (event: AdminSocketEvent, sound: boolean): boolean => {
    if (event.name === "order.created") {
      const { orderId, number, totalCents, itemCount } = event.payload;
      if (sound) playChime();
      toast({
        title: "New order",
        description: `${number} · ${itemCount} ${itemCount === 1 ? "book" : "books"} · ${formatCents(totalCents)}`,
        action: {
          label: "Open",
          onClick: () => router.push(adminOrdersHref(new URLSearchParams(), { order: orderId })),
        },
      });
      return true;
    }
    if (event.name === "stock.low") {
      const { title, stock, threshold } = event.payload;
      toast({
        title: stock === 0 ? `Sold out: ${title}` : `Low stock: ${title}`,
        description: `${stock} left (alert at ${threshold})`,
        variant: stock === 0 ? "error" : "neutral",
        action: {
          label: "Restock",
          onClick: () => router.push(routes.admin.inventory({ lowOnly: true })),
        },
      });
      return true;
    }
    return false;
  };
}
