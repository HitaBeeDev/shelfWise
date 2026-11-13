import { Logger } from "@nestjs/common";
import { createTransport, type Transporter } from "nodemailer";
import { Resend } from "resend";

import type { Env } from "../config/env.js";

/** One email, rendered. */
export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  /** The plain-text part: mail clients that don't show HTML, and spam filters, read it. */
  text: string;
  /**
   * Same key, same email: Resend sends it once even when a retried job asks again
   * (24 h window). SMTP has no such thing; the job's deterministic id is the guard there.
   */
  idempotencyKey: string;
}

/**
 * Where email goes (CHECKLIST 15): Resend's HTTP API in production, SMTP locally (Mailpit
 * catches everything; http://localhost:8025). Tests swap in a recorder or use Mailpit.
 * `send` throws on any failure, so the email job is retried with backoff.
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
    // 465 is TLS from the first byte; anything else (Mailpit's 1025) starts plain.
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
    // The SDK reports failures in `error` instead of throwing: turn them into a throw, or
    // the job would count an unsent email as done.
    const { error } = await this.resend.emails.send(
      { from: this.from, to, subject, html, text },
      { idempotencyKey },
    );
    if (error) throw new Error(`Resend refused the email (${error.name}): ${error.message}`);
  }
}

/** Resend when a key is configured (production requires one), else SMTP (Mailpit). */
export function mailTransportFor(
  env: Pick<Env, "RESEND_API_KEY" | "EMAIL_FROM" | "SMTP_HOST" | "SMTP_PORT">,
): MailTransport {
  const transport = env.RESEND_API_KEY
    ? new ResendMailTransport(env.RESEND_API_KEY, env.EMAIL_FROM)
    : new SmtpMailTransport(env.SMTP_HOST, env.SMTP_PORT, env.EMAIL_FROM);
  new Logger("Mail").log(`Email goes out through ${transport.name} as ${env.EMAIL_FROM}`);
  return transport;
}
