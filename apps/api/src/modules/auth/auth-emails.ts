import { createHash } from "node:crypto";

import { Injectable, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { EmailJobs } from "../../mail/email.jobs.js";
import { accountEmailOf } from "../../mail/email-job-payload.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderPasswordReset, renderVerifyEmail } from "../../mail/templates/account-emails.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { type AccountEmailJob, EMAIL_JOBS } from "../../queues/email-job.js";

export const verifyEmailUrl = (origin: string, token: string) =>
  `${origin}/auth/verify-email?token=${encodeURIComponent(token)}`;
export const resetPasswordUrl = (origin: string, token: string) =>
  `${origin}/auth/reset-password?token=${encodeURIComponent(token)}`;

/**
 * Sends nothing that couldn't work any more: an expired link, a deleted account, or
 * verification for an already confirmed address.
 */
@Injectable()
export class AuthEmails implements OnModuleInit {
  constructor(
    private readonly emails: EmailJobs,
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  onModuleInit(): void {
    this.emails.register(EMAIL_JOBS.verifyEmail, (d) => this.verification(accountEmailOf(d)));
    this.emails.register(EMAIL_JOBS.passwordReset, (d) => this.passwordReset(accountEmailOf(d)));
  }

  async verification(job: AccountEmailJob, now = new Date()): Promise<MailMessage | null> {
    const user = await this.recipient(job, now);
    if (!user || user.emailVerifiedAt) return null;
    const url = verifyEmailUrl(this.origin, job.token);
    const email = await renderVerifyEmail({ name: user.name, url });
    return { to: user.email, ...email, idempotencyKey: `verify-email/${tokenKey(job.token)}` };
  }

  async passwordReset(job: AccountEmailJob, now = new Date()): Promise<MailMessage | null> {
    const user = await this.recipient(job, now);
    if (!user) return null;
    const url = resetPasswordUrl(this.origin, job.token);
    const email = await renderPasswordReset({ name: user.name, url });
    return { to: user.email, ...email, idempotencyKey: `password-reset/${tokenKey(job.token)}` };
  }

  private async recipient(job: AccountEmailJob, now: Date) {
    if (!(Date.parse(job.expiresAt) > now.getTime())) return null;
    return this.prisma.user.findUnique({
      where: { id: job.userId },
      select: { email: true, name: true, emailVerifiedAt: true },
    });
  }

  private get origin(): string {
    return this.config.env.WEB_ORIGIN[0]!;
  }
}

/** Keeps the raw token away from the email provider. */
const tokenKey = (token: string) => createHash("sha256").update(token).digest("hex").slice(0, 32);
