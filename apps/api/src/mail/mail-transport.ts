import { Logger } from "@nestjs/common";
import { createTransport, type Transporter } from "nodemailer";
import { Resend } from "resend";

import type { Env } from "../config/env.js";

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  /** Read by clients without HTML, and by spam filters. */
  text: string;
  /**
   * Resend sends a key once within 24 h, so retried jobs don't double-send. SMTP has no
   * equivalent; the job's deterministic id guards it there.
   */
  idempotencyKey: string;
}

/**
 * Resend in production, SMTP (Mailpit) locally. `send` throws on any failure so the job
 * retries.
 */
export abstract class MailTransport {
  abstract readonly name: string;
  abstract send(message: MailMessage): Promise<void>;
}

export class SmtpMailTransport extends MailTransport {
  readonly name: string;
  private readonly smtp: Transporter;

  constructor(
    host: string,
    port: number,
    private readonly from: string,
  ) {
    super();
    this.name = `SMTP ${host}:${port}`;
    // 465 is TLS from the first byte; other ports start plain.
    this.smtp = createTransport({ host, port, secure: port === 465 });
  }

  async send({ to, subject, html, text }: MailMessage): Promise<void> {
    await this.smtp.sendMail({ from: this.from, to, subject, html, text });
  }
}

export class ResendMailTransport extends MailTransport {
  readonly name = "Resend";
  private readonly resend: Resend;

  constructor(
    apiKey: string,
    private readonly from: string,
  ) {
    super();
    this.resend = new Resend(apiKey);
  }

  async send({ to, subject, html, text, idempotencyKey }: MailMessage): Promise<void> {
    // The SDK returns errors instead of throwing; without a throw the job would count an
    // unsent email as done.
    const { error } = await this.resend.emails.send(
      { from: this.from, to, subject, html, text },
      { idempotencyKey },
    );
    if (error) throw new Error(`Resend refused the email (${error.name}): ${error.message}`);
  }
}

/** EMAIL_OFF: a deployment without a mail service logs each email instead of sending it. */
export class OffMailTransport extends MailTransport {
  readonly name = "nothing (EMAIL_OFF)";
  private readonly log = new Logger("Mail");

  send({ subject }: MailMessage): Promise<void> {
    this.log.log(`Not sent (EMAIL_OFF): ${subject}`);
    return Promise.resolve();
  }
}

export function mailTransportFor(
  env: Pick<Env, "RESEND_API_KEY" | "EMAIL_FROM" | "SMTP_HOST" | "SMTP_PORT"> &
    Partial<Pick<Env, "EMAIL_OFF">>,
): MailTransport {
  const transport = env.EMAIL_OFF
    ? new OffMailTransport()
    : env.RESEND_API_KEY
      ? new ResendMailTransport(env.RESEND_API_KEY, env.EMAIL_FROM)
      : new SmtpMailTransport(env.SMTP_HOST, env.SMTP_PORT, env.EMAIL_FROM);
  new Logger("Mail").log(`Email goes out through ${transport.name} as ${env.EMAIL_FROM}`);
  return transport;
}
