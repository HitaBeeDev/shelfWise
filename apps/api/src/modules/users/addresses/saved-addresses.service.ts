import { Injectable, NotFoundException } from "@nestjs/common";
import {
  type SavedAddress,
  type SavedAddresses,
  type SavedAddressInput,
  type SavedAddressUpdate,
} from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { withUserLocked } from "../../../prisma/user-lock.js";
import { addSavedAddress } from "./add-saved-address.js";
import { handDefaultToNewest, makeDefault } from "./default-address.js";
import { savedAddressSelect, toAddress } from "./saved-address-row.js";

export const NO_ADDRESS = "No saved address with that id.";

type Tx = Prisma.TransactionClient;

/** Every change locks the user row, so two tabs can't break the limit or the single default. */
@Injectable()
export class SavedAddressesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<SavedAddresses> {
    const rows = await this.prisma.savedAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }, { id: "asc" }],
      select: savedAddressSelect,
    });
    return { addresses: rows.map(toAddress) };
  }

  add(userId: string, input: SavedAddressInput): Promise<SavedAddress> {
    return withUserLocked(this.prisma, userId, (tx) => addSavedAddress(tx, userId, input));
  }

  async update(userId: string, id: string, input: SavedAddressUpdate): Promise<SavedAddress> {
    return withUserLocked(this.prisma, userId, async (tx) => {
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
      if (isDefault) return makeDefault(tx, userId, id);
      return toAddress(
        await tx.savedAddress.findUniqueOrThrow({ where: { id }, select: savedAddressSelect }),
      );
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    if (!isUuid(id)) return;
    await withUserLocked(this.prisma, userId, async (tx) => {
      const gone = await tx.savedAddress.findFirst({
        where: { id, userId },
        select: { isDefault: true },
      });
      if (!gone) return;
      await tx.savedAddress.delete({ where: { id }, select: { id: true } });
      if (!gone.isDefault) return;
      await handDefaultToNewest(tx, userId);
    });
  }

  private async own(tx: Tx, userId: string, id: string) {
    const row = isUuid(id)
      ? await tx.savedAddress.findFirst({ where: { id, userId }, select: { id: true } })
      : null;
    if (!row) throw new NotFoundException(NO_ADDRESS);
  }
}
