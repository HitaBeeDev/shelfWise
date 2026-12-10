import type { OrderTransactions } from "../../events/order-transactions.js";
import { transitionOrder } from "../transition-order.js";

/** Delivers a SHIPPED order once its last parcel has arrived; true when it did. */
export function deliverOrderIfComplete(
  transactions: OrderTransactions,
  orderId: string,
): Promise<boolean> {
  return transactions.run(async (tx) => {
    const [order] = await tx.$queryRaw<{ status: string }[]>`
      SELECT status::text AS status FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    if (order?.status !== "SHIPPED") return false;
    const onTheWay = await tx.shipment.count({ where: { orderId, deliveredAt: null } });
    if (onTheWay > 0) return false;
    await transitionOrder(tx, orderId, "SHIPPED", "DELIVERED");
    return true;
  });
}
