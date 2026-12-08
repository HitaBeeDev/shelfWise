import { Injectable, Logger } from "@nestjs/common";
import type { AdminSocketEvent } from "@shelfwise/shared";
import { Emitter } from "@socket.io/redis-emitter";

import { makePublishSafe } from "../../common/redis-publisher.js";
import { AppConfig } from "../../config/config.module.js";
import { RedisService } from "../../redis/redis.service.js";
import { ADMIN_NAMESPACE } from "./admin.gateway.js";

/**
 * The worker's route into the admin feed. Publishing never throws: with Redis down the
 * event is lost and logged, but the data is committed and admins catch up on reconnect.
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
