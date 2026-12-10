import { createHash, randomBytes } from "node:crypto";

import { BadRequestException, Injectable } from "@nestjs/common";
import { EMAIL_VERIFICATION_TTL_HOURS } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { EmailQueue } from "../../queues/email.queue.js";
import { EMAIL_JOBS } from "../../queues/email-job.js";

export const BAD_LINK = "This link is invalid or has expired. Ask for a new one.";
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailQueue,
  ) {}

  async verifyEmail(token: string): Promise<void> {
    const row = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash: sha256(token) },
      select: { userId: true, expiresAt: true },
    });
    // Not 401: the web client answers a 401 by refreshing the session and retrying.
    if (!row || row.expiresAt <= new Date()) throw new BadRequestException(BAD_LINK);
    await this.prisma.$transaction([
      this.prisma.user.updateMany({
        where: { id: row.userId, emailVerifiedAt: null },
        data: { emailVerifiedAt: new Date() },
      }),
      this.prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } }),
    ]);
  }

  async resendVerification(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { emailVerifiedAt: true },
    });
    if (!user || user.emailVerifiedAt) return;
    await this.sendVerification(userId);
  }

  /**
   * Only the token's hash is stored; the raw token exists only in the email job.
   */
  async sendVerification(userId: string): Promise<void> {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_HOURS * 3_600_000);
    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.deleteMany({ where: { userId } }),
      this.prisma.emailVerificationToken.create({
        data: { userId, tokenHash: sha256(token), expiresAt },
        select: { id: true },
      }),
    ]);
    await this.emails.enqueueAccountEmail(EMAIL_JOBS.verifyEmail, {
      userId,
      token,
      expiresAt: expiresAt.toISOString(),
    });
  }
}
