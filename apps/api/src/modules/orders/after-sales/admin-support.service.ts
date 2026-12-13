import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { SupportRequest } from "@shelfwise/shared";

import { isUuid } from "../../../common/uuid.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmailQueue } from "../../../queues/email.queue.js";
import { supportSelect as select, toRequest } from "./support-view.js";

/** The open requests staff answer; the answer goes out by email. */
@Injectable()
export class AdminSupportService {
  private readonly log = new Logger("Support");

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
  ) {}

  async list(): Promise<{ requests: SupportRequest[] }> {
    const rows = await this.prisma.supportRequest.findMany({
      // Demo visitors' messages are examples, deleted with their account.
      where: { status: "OPEN", OR: [{ userId: null }, { user: { demoExpiresAt: null } }] },
      select,
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return { requests: rows.map(toRequest) };
  }

  async answer(id: string, answer: string, close: boolean): Promise<SupportRequest> {
    if (!isUuid(id)) throw new NotFoundException("No support request with that id.");
    const row = await this.prisma.supportRequest
      .update({
        where: { id },
        data: { answer, answeredAt: new Date(), status: close ? "CLOSED" : "ANSWERED" },
        select,
      })
      .catch(() => {
        throw new NotFoundException("No support request with that id.");
      });
    await this.emails
      .enqueueNotice({ notice: "support", refId: id, key: row.answeredAt!.toISOString() })
      .catch((error: unknown) => this.log.error(`Support answer not queued: ${String(error)}`));
    return toRequest(row);
  }
}
