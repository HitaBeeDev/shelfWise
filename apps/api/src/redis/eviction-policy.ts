import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { describeError, RedisService } from "./redis.service.js";

/** The only policy BullMQ is safe with: Redis refuses writes when full, never drops keys. */
export const REQUIRED_POLICY = "noeviction";

/** `maxmemory_policy` from `INFO memory` output, or null when the server doesn't say. */
export function parseEvictionPolicy(info: string): string | null {
  return /^maxmemory_policy:(\S+)/m.exec(info)?.[1] ?? null;
}

export type PolicyVerdict =
  { ok: true; policy: string } | { ok: false; policy: string | null; message: string };

/** What a policy means for queue data (pure). */
export function judgePolicy(policy: string | null): PolicyVerdict {
  if (policy === REQUIRED_POLICY) return { ok: true, policy };
  if (policy === null) {
    return {
      ok: false,
      policy,
      message:
        "Redis doesn't report its eviction policy (INFO memory): check it is noeviction in the " +
        "provider's console (Upstash: the database's Eviction setting must be off)",
    };
  }
  return {
    ok: false,
    policy,
    message:
      `Redis eviction policy is ${policy}: under memory pressure Redis may delete queue ` +
      `jobs (captures, emails) silently. Set it to ${REQUIRED_POLICY} ` +
      "(Upstash: turn the database's Eviction setting off), and keep a TTL on every cache key",
  };
}

/**
 * ★ BullMQ requires `noeviction` (CHECKLIST 15): with an evicting policy a full Redis
 * drops keys, including waiting jobs and their locks, so a capture or an email can
 * vanish without an error. The cache shares this Redis, which is fine under
 * `noeviction` because every cache key has a TTL (`redis-ttl.spec.ts`).
 *
 * Checked when the API and the worker start: an evicting policy is logged as an error
 * (not fatal: refusing to start would stop captures too), an unreported one as a
 * warning to check the console. Skipped in tests.
 */
@Injectable()
export class EvictionPolicyCheck implements OnApplicationBootstrap {
  private readonly log = new Logger("Redis");

  constructor(
    private readonly redis: RedisService,
    private readonly config: AppConfig,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.env.NODE_ENV === "test") return;
    // In the background: boot doesn't wait for Redis (it may be briefly down on deploy).
    void this.check();
  }

  async check(): Promise<PolicyVerdict | null> {
    let info: string;
    try {
      info = await this.redis.info("memory");
    } catch (error) {
      this.log.warn(`Eviction policy not checked: ${describeError(error as Error)}`);
      return null;
    }
    const verdict = judgePolicy(parseEvictionPolicy(info));
    if (verdict.ok) this.log.log(`Eviction policy ${verdict.policy}: safe for the queues`);
    else if (verdict.policy === null) this.log.warn(verdict.message);
    else this.log.error(verdict.message);
    return verdict;
  }
}
