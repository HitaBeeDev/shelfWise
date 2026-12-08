import { createHash, randomBytes } from "node:crypto";

import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  type GiftClaimInput,
  type GiftClaims,
  type GiftClaimToken,
  shareTokenSchema,
} from "@shelfwise/shared";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const NOT_SHARED = "This wishlist isn't shared, or the link has changed.";
export const OWN_LIST = "This is your own list: what others buy stays a surprise.";
export const ALREADY_BOUGHT = "Someone already marked this one as bought.";
const NOT_YOURS = "No 'bought' mark of yours on this book.";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Buyers mark what they bought on a shared list; the owner never sees it, including on
 * their own shared page. No account needed: the link is the key. The buyer's browser gets
 * a random token whose hash is stored, and only it takes the claim back. First claim wins.
 */
@Injectable()
export class GiftClaimsService {
  constructor(private readonly prisma: PrismaService) {}

  async claims(token: string, viewerId: string | null): Promise<GiftClaims> {
    const list = await this.list(token);
    if (viewerId === list.userId) return { hidden: true, claims: [] };
    const rows = await this.prisma.giftClaim.findMany({
      where: { wishlistId: list.id, item: { product: { isActive: true } } },
      orderBy: [{ claimedAt: "asc" }, { productId: "asc" }],
      select: { productId: true, claimedAt: true, buyerName: true },
    });
    return {
      hidden: false,
      claims: rows.map((r) => ({ ...r, claimedAt: r.claimedAt.toISOString() })),
    };
  }

  async claim(
    token: string,
    viewerId: string | null,
    input: GiftClaimInput,
  ): Promise<GiftClaimToken> {
    const list = await this.list(token);
    if (viewerId === list.userId) throw new ForbiddenException(OWN_LIST);
    const item = await this.prisma.wishlistItem.findFirst({
      where: { wishlistId: list.id, productId: input.productId, product: { isActive: true } },
      select: { productId: true },
    });
    if (!item) throw new NotFoundException("That book isn't on this list.");
    const claimToken = randomBytes(24).toString("base64url");
    try {
      await this.prisma.giftClaim.create({
        data: {
          wishlistId: list.id,
          productId: item.productId,
          buyerName: input.buyerName || null,
          claimTokenHash: hash(claimToken),
        },
        select: { productId: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException(ALREADY_BOUGHT);
      }
      throw error;
    }
    return { claimToken };
  }

  async release(token: string, productId: string, claimToken: string): Promise<void> {
    const list = await this.list(token);
    const { count } = UUID.test(productId)
      ? await this.prisma.giftClaim.deleteMany({
          where: { wishlistId: list.id, productId, claimTokenHash: hash(claimToken) },
        })
      : { count: 0 };
    if (count === 0) throw new NotFoundException(NOT_YOURS);
  }

  /** A bad or revoked link is a 404. */
  private async list(token: string) {
    const list = shareTokenSchema.safeParse(token).success
      ? await this.prisma.wishlist.findUnique({
          where: { shareToken: token },
          select: { id: true, userId: true },
        })
      : null;
    if (!list) throw new NotFoundException(NOT_SHARED);
    return list;
  }
}
