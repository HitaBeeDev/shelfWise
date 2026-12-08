import { Global, Module } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { EmailJobs } from "./email.jobs.js";
import { MailTransport, mailTransportFor } from "./mail-transport.js";

/** Global so domain modules can register their composers with EmailJobs. */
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
