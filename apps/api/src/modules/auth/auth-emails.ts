import { createHash } from "node:crypto";

import { Injectable, type OnModuleInit } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { accountEmailOf, EmailJobs } from "../../mail/email.jobs.js";
import type { MailMessage } from "../../mail/mail-transport.js";
import { renderPasswordReset, renderVerifyEmail } from "../../mail/templates/account-emails.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { type AccountEmailJob, EMAIL_JOBS } from "../../queues/email.queue.js";

/** The website's pages for the emailed links (apps/web `routes.verifyEmail`, `resetPassword`). */
export const verifyEmailUrl = (origin: string, token: string) =>
  `${origin}/auth/verify-email?token=${encodeURIComponent(token)}`;
export const resetPasswordUrl = (origin: string, token: string) =>
  `${origin}/auth/reset-password?token=${encodeURIComponent(token)}`;

/**
 * ★ The account emails (CHECKLIST 15 / 10.1): verification and password reset, composed
 * in the worker. The tokens are issued by Phase 10's auth flows, which queue them with
 * `EmailQueue.enqueueAccountEmail`; this only turns a queued token into an email, and
 * sends nothing that couldn't work any more:
 *
 * - the link expired (a backlog, or retries ran out of time) → nothing;
 * - the account is gone → nothing;
 * - verification for an address already confirmed → nothing.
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

  /** The account, or null when the link expired or the account is gone. */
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

/** Idempotency for one token without handing the token to the email provider as a key. */
const tokenKey = (token: string) => createHash("sha256").update(token).digest("hex").slice(0, 32);
