import { adminOrdersHref } from "@/lib/admin-order-params/admin-orders-href";

/** Orders page searched by this email or number (the orders search matches both). */
export const ordersFor = (q: string) => adminOrdersHref(new URLSearchParams(), { q });
