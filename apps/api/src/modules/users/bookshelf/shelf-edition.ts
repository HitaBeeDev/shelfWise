import { NotFoundException } from "@nestjs/common";

import { isUuid } from "../../../common/uuid.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import { NO_BOOK } from "./shelf-errors.js";

/** An edition the shop still sells, else 404. */
export async function findActiveEdition(
  prisma: Pick<PrismaService, "product">,
  productId: string,
): Promise<{ id: string; workId: string; pages: number }> {
  const product = isUuid(productId)
    ? await prisma.product.findFirst({
        where: { id: productId, isActive: true },
        select: { id: true, workId: true, pages: true },
      })
    : null;
  if (!product) throw new NotFoundException(NO_BOOK);
  return product;
}
