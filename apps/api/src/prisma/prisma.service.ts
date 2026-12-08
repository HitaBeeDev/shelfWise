import { Injectable, type OnModuleDestroy } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { PrismaClient } from "../generated/prisma/client.js";
import { postgresAdapter } from "./adapter.js";

/**
 * Connects on the first query, not at boot, so a database briefly unreachable during a
 * deploy doesn't crash-loop the API. Disconnects on shutdown so pool sockets don't keep the
 * process alive.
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
