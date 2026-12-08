import { type INestApplicationContext, Logger } from "@nestjs/common";
import { IoAdapter } from "@nestjs/platform-socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { Redis } from "ioredis";
import type { Server, ServerOptions } from "socket.io";

import { AppConfig } from "../config/config.module.js";
import { makePublishSafe, makeSubscribeSafe } from "./redis-publisher.js";

/**
 * Socket.IO with the same CORS as REST. The Redis adapter is how the worker, which has no
 * socket server, reaches admins. The publisher fails fast so this instance keeps serving
 * its own admins when Redis is down; the subscriber waits for Redis however long it takes.
 */
export class SocketIoAdapter extends IoAdapter {
  private readonly log = new Logger("SocketIoAdapter");
  private readonly clients: Redis[] = [];

  constructor(
    private readonly app: INestApplicationContext,
    private readonly origins: readonly string[],
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const cors = { origin: [...this.origins], credentials: true };
    const server = super.createIOServer(port, { ...options, cors } as ServerOptions);
    const { REDIS_URL, SOCKET_IO_REDIS_KEY } = this.app.get(AppConfig).env;
    const pub = makePublishSafe(
      new Redis(REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy }),
      this.log,
    );
    const sub = makeSubscribeSafe(
      new Redis(REDIS_URL, { maxRetriesPerRequest: null, retryStrategy }),
    );
    for (const client of [pub, sub]) client.on("error", () => undefined); // RedisService logs outages
    this.clients.push(pub, sub);
    server.adapter(createAdapter(pub, sub, { key: SOCKET_IO_REDIS_KEY }));
    return server;
  }

  override async close(server: Server): Promise<void> {
    await super.close(server);
    for (const client of this.clients.splice(0)) client.disconnect();
  }
}

/** Capped at 5 s, forever, like RedisService. */
const retryStrategy = (attempt: number) => Math.min(attempt * 200, 5_000);
