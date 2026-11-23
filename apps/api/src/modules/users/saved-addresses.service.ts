import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  type Address,
  sameAddress,
  SAVED_ADDRESSES_MAX,
  type SavedAddress,
  type SavedAddresses,
  type SavedAddressInput,
  type SavedAddressUpdate,
} from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const NO_ADDRESS = "No saved address with that id.";
export const ADDRESSES_FULL = `You have ${SAVED_ADDRESSES_MAX} saved addresses. Delete one first.`;

const select = {
  id: true,
  label: true,
  fullName: true,
  line1: true,
  line2: true,
  postalCode: true,
  city: true,
  country: true,
  isDefault: true,
} satisfies Prisma.SavedAddressSelect;
type Row = Prisma.SavedAddressGetPayload<{ select: typeof select }>;

const toAddress = (row: Row): SavedAddress => ({
  id: row.id,
  label: row.label,
  fullName: row.fullName,
  line1: row.line1,
  ...(row.line2 ? { line2: row.line2 } : {}),
  postalCode: row.postalCode,
  city: row.city,
  country: row.country as Address["country"],
  isDefault: row.isDefault,
});

type Tx = Prisma.TransactionClient;

/**
 * ★ Saved addresses (CHECKLIST 25.7): up to 10 per account, picked at checkout for
 * shipping or billing and managed under Account → Addresses. The first one is the
 * default, and while any exist exactly one is (a partial unique index backs this up);
 * deleting the default hands it to the newest remaining one. Saving an address the
 * account already has returns that one, so checkout's "save this address" can't make
 * duplicates. Every change runs in one transaction that locks the user row, so two tabs
 * can't break the limit or the single default. Scoped to the owner throughout.
 */
@Injectable()
export class SavedAddressesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<SavedAddresses> {
    const rows = await this.prisma.savedAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }, { id: "asc" }],
      select,
    });
    return { addresses: rows.map(toAddress) };
  }

  async add(userId: string, input: SavedAddressInput): Promise<SavedAddress> {
    return this.locked(userId, async (tx) => {
      const rows = await tx.savedAddress.findMany({ where: { userId }, select });
      const { label, isDefault, ...address } = input;
      const existing = rows.find((r) => sameAddress(toAddress(r), address));
      if (existing) {
        const row = await tx.savedAddress.update({
          where: { id: existing.id },
          data: { ...(label && !existing.label ? { label } : {}) },
          select,
        });
        if (isDefault && !row.isDefault) return this.makeDefault(tx, userId, row.id);
        return toAddress(row);
      }
      if (rows.length >= SAVED_ADDRESSES_MAX) throw new ConflictException(ADDRESSES_FULL);
      const first = rows.length === 0;
      if (isDefault && !first) {
        await tx.savedAddress.updateMany({ where: { userId }, data: { isDefault: false } });
      }
      const row = await tx.savedAddress.create({
        data: {
          userId,
          label: label || null,
          fullName: address.fullName,
          line1: address.line1,
          line2: address.line2 || null,
          postalCode: address.postalCode,
          city: address.city,
          country: address.country,
          isDefault: first || isDefault === true,
        },
        select,
      });
      return toAddress(row);
    });
  }

  async update(userId: string, id: string, input: SavedAddressUpdate): Promise<SavedAddress> {
    return this.locked(userId, async (tx) => {
      await this.own(tx, userId, id);
      const { isDefault, label, line2, ...rest } = input;
      await tx.savedAddress.update({
        where: { id },
        data: {
          ...rest,
          ...(label !== undefined && { label: label || null }),
          ...(line2 !== undefined && { line2: line2 || null }),
        },
        select: { id: true },
      });
      if (isDefault) return this.makeDefault(tx, userId, id);
      return toAddress(await tx.savedAddress.findUniqueOrThrow({ where: { id }, select }));
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    if (!UUID.test(id)) return;
    await this.locked(userId, async (tx) => {
      const gone = await tx.savedAddress.findFirst({
        where: { id, userId },
        select: { isDefault: true },
      });
      if (!gone) return;
      await tx.savedAddress.delete({ where: { id }, select: { id: true } });
      if (!gone.isDefault) return;
      const next = await tx.savedAddress.findFirst({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        select: { id: true },
      });
      if (next) {
        await tx.savedAddress.update({
          where: { id: next.id },
          data: { isDefault: true },
          select: { id: true },
        });
      }
    });
  }

  private async makeDefault(tx: Tx, userId: string, id: string): Promise<SavedAddress> {
    await tx.savedAddress.updateMany({
      where: { userId, isDefault: true, NOT: { id } },
      data: { isDefault: false },
    });
    return toAddress(
      await tx.savedAddress.update({ where: { id }, data: { isDefault: true }, select }),
    );
  }

  private async own(tx: Tx, userId: string, id: string) {
    const row = UUID.test(id)
      ? await tx.savedAddress.findFirst({ where: { id, userId }, select: { id: true } })
      : null;
    if (!row) throw new NotFoundException(NO_ADDRESS);
  }

  private locked<T>(userId: string, work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
      return work(tx);
    });
  }
}
