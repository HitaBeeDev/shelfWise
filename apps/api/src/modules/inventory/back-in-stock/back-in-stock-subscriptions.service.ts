import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";

import type { RequestUser } from "../../../common/request-user.js";
import { PrismaService } from "../../../prisma/prisma.service.js";

const SIGN_IN = "Sign in to be told when this book is back.";
const NOT_FOUND = "No book with that address.";

/** Signed-in only: the email is verified, so asking is consent without double opt-in. */
@Injectable()
export class BackInStockSubscriptions {
  constructor(private readonly prisma: PrismaService) {}

  async status(user: RequestUser | null, slug: string): Promise<{ subscribed: boolean }> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const book = await this.book(slug);
    const row = await this.prisma.backInStockSubscription.findUnique({
      where: { userId_productId: { userId: user.id, productId: book.id } },
      select: { id: true },
    });
    return { subscribed: row !== null };
  }

  async subscribe(user: RequestUser | null, slug: string): Promise<void> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const book = await this.book(slug);
    if (book.stock > 0) {
      throw new ConflictException("This book is in stock: you can order it now.");
    }
    if (book.outOfPrint) {
      throw new ConflictException("This edition is out of print: it won't be back.");
    }
    await this.prisma.backInStockSubscription.createMany({
      data: { userId: user.id, productId: book.id },
      skipDuplicates: true,
    });
  }

  async cancel(user: RequestUser | null, slug: string): Promise<void> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const book = await this.book(slug);
    await this.prisma.backInStockSubscription.deleteMany({
      where: { userId: user.id, productId: book.id },
    });
  }

  private async book(slug: string) {
    const book = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true, stock: true, outOfPrint: true },
    });
    if (!book) throw new NotFoundException(NOT_FOUND);
    return book;
  }
}
