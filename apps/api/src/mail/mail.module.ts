import { Global, Module } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { EmailJobs } from "./email.jobs.js";
import { MailTransport, mailTransportFor } from "./mail-transport.js";

/**
 * Email (CHECKLIST 15): the transport (Resend in production, SMTP/Mailpit locally) and the
 * `email` queue's processor. Global: domain modules register their email composers with
 * EmailJobs. Infrastructure, not a domain: it serves no routes.
 */
@Global()
@Module({
  providers: [
    {
      provide: MailTransport,
      inject: [AppConfig],
      useFactory: (config: AppConfig) => mailTransportFor(config.env),
    },
    EmailJobs,
  ],
  exports: [MailTransport, EmailJobs],
})
export class MailModule {}
