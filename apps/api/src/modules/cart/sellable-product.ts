import { ConflictException, NotFoundException } from "@nestjs/common";

import { isUuid } from "../../common/uuid.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { NO_SUCH_BOOK, SOLD_OUT } from "./cart-errors.js";

/** An active, in-stock edition, else the 404 / 409 the cart answers with. */
export async function findSellableProduct(
  db: Pick<PrismaService, "product">,
  productId: string,
): Promise<{ stock: number; priceCents: number }> {
  const product = isUuid(productId)
    ? await db.product.findFirst({
        where: { id: productId, isActive: true },
        select: { stock: true, priceCents: true },
      })
    : null;
  if (!product) throw new NotFoundException(NO_SUCH_BOOK);
  if (product.stock <= 0) throw new ConflictException(SOLD_OUT);
  return product;
}
