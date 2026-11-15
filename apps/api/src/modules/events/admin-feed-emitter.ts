import { Injectable, Logger } from "@nestjs/common";
import type { AdminSocketEvent } from "@shelfwise/shared";
import { Emitter } from "@socket.io/redis-emitter";

import { makePublishSafe } from "../../common/redis-publisher.js";
import { AppConfig } from "../../config/config.module.js";
import { RedisService } from "../../redis/redis.service.js";
import { ADMIN_NAMESPACE } from "./admin.gateway.js";

/**
 * ★ The worker's way into the admin live feed (CHECKLIST 17): `@socket.io/redis-emitter`
 * publishes the event to Redis, and the API's Socket.IO Redis adapter delivers it to the
 * admins connected to any API instance. The worker has no socket server of its own;
 * `stock.low` and the expiry sweep's `order.status_changed` come from here.
 *
 * Uses the worker's RedisService connection (PUBLISH only), with a publish that never
 * throws (Redis down → the event is lost and logged once; the data is committed, and an
 * admin catches up on their next reconnect).
 */
@Injectable()
export class AdminFeedEmitter {
  private readonly log = new Logger("AdminFeedEmitter");
  private emitter: Emitter | undefined;

  constructor(
    private readonly redis: RedisService,
    private readonly config: AppConfig,
  ) {}

  emit(event: AdminSocketEvent): void {
    this.emitter ??= new Emitter(makePublishSafe(this.redis, this.log), {
      key: this.config.env.SOCKET_IO_REDIS_KEY,
    }).of(ADMIN_NAMESPACE);
    this.emitter.emit(event.name, event.payload);
  }
}
