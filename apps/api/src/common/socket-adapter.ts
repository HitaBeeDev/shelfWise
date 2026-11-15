import { type INestApplicationContext, Logger } from "@nestjs/common";
import { IoAdapter } from "@nestjs/platform-socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { Redis } from "ioredis";
import type { Server, ServerOptions } from "socket.io";

import { AppConfig } from "../config/config.module.js";
import { makePublishSafe, makeSubscribeSafe } from "./redis-publisher.js";

/**
 * Socket.IO on the API's HTTP server (CHECKLIST 17):
 *
 * - CORS as for the REST API (app.setup.ts): only the website's origins, with credentials.
 * - ★ The Redis adapter: every broadcast is also published to Redis, and every API
 *   instance delivers what the others (and the worker's emitter, AdminFeedEmitter)
 *   publish. That is how the worker, which has no socket server, reaches admins, and
 *   how a second API instance would.
 *
 * Two connections of its own: a publisher (fails fast and never throws, makePublishSafe;
 * Redis down → this instance still delivers to its own admins) and a subscriber (waits
 * for Redis however long it takes, resubscribes after a reconnect, and never leaves a
 * rejected promise behind when closed, makeSubscribeSafe). Channels are
 * prefixed with SOCKET_IO_REDIS_KEY.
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

/** Reconnect with backoff, capped at 5 s, forever (like RedisService). */
const retryStrategy = (attempt: number) => Math.min(attempt * 200, 5_000);
