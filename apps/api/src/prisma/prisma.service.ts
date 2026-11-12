import { Injectable, type OnModuleDestroy } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { PrismaClient } from "../generated/prisma/client.js";
import { postgresAdapter } from "./adapter.js";

/**
 * The API's one database client (CHECKLIST 9): a singleton, injected wherever data is
 * read or written (`constructor(private readonly prisma: PrismaService)`).
 *
 * - Prisma 7 talks to Postgres through a driver adapter (node-postgres), built from the
 *   validated DATABASE_URL (the pooled connection on Neon), with the session time zone
 *   pinned to UTC (src/prisma/adapter.ts).
 * - It connects on the first query, not at boot: a database that is briefly unreachable
 *   during a deploy shouldn't crash-loop the API; `/health/ready` reports it instead.
 * - On shutdown (SIGTERM → app.close(), see shutdown.ts) it disconnects, so the pool's
 *   sockets don't keep the process alive after the HTTP server has closed.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: AppConfig) {
    super({ adapter: postgresAdapter(config.env.DATABASE_URL) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
