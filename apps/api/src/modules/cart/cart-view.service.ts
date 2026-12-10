import { Injectable } from "@nestjs/common";
import type { Cart, CartItem, SavedCartItem } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { toSummary } from "../products/product-summary.js";
import { priceLine, priceSavedLine } from "./cart-line.js";
import { type CartRow, giftOf } from "./cart-row.js";

/** Builds the contract's Cart at current prices, storing quantities lowered to the stock left. */
@Injectable()
export class CartView {
  constructor(private readonly prisma: PrismaService) {}

  async toCart(cart: CartRow): Promise<Cart> {
    const lowered: { id: string; quantity: number }[] = [];
    const saved = cart.items
      .filter((row): row is CartRow["items"][number] & { savedAt: Date } => row.savedAt !== null)
      .sort((a, b) => b.savedAt.getTime() - a.savedAt.getTime())
      .map((row): SavedCartItem => {
        const { isActive: _active, ...summaryRow } = row.product;
        return {
          id: row.id,
          product: toSummary(summaryRow),
          ...priceSavedLine(row, row.product),
          savedAt: row.savedAt.toISOString(),
          gift: giftOf(row),
        };
      });
    const items = cart.items
      .filter((row) => row.savedAt === null)
      .map((row): CartItem => {
        const { isActive, ...summaryRow } = row.product;
        const priced = priceLine(row, { ...row.product, isActive });
        if (priced.store) lowered.push({ id: row.id, quantity: priced.store.quantity });
        return {
          id: row.id,
          product: toSummary(summaryRow),
          quantity: priced.quantity,
          unitPriceCents: priced.unitPriceCents,
          lineTotalCents: priced.lineTotalCents,
          notice: priced.notice,
          previousUnitPriceCents: priced.previousUnitPriceCents,
          gift: giftOf(row),
        };
      });
    await this.storeLowered(lowered);
    return {
      id: cart.id,
      items,
      itemCount: items.reduce((n, i) => n + (i.notice === "OUT_OF_STOCK" ? 0 : i.quantity), 0),
      subtotalCents: items.reduce((sum, i) => sum + i.lineTotalCents, 0),
      saved,
    };
  }

  private async storeLowered(lowered: { id: string; quantity: number }[]): Promise<void> {
    if (lowered.length === 0) return;
    await this.prisma.$transaction(
      lowered.map(({ id, quantity }) =>
        this.prisma.cartItem.update({
          where: { id },
          data: { quantity, quantityReduced: true },
          select: { id: true },
        }),
      ),
    );
  }
}
