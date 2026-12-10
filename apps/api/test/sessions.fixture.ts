import { loadConfig } from "../src/config/config.module.js";
import { SessionStore } from "../src/modules/auth/session-store.js";
import { RedisService } from "../src/redis/redis.service.js";

export function setup(redisDb = 2) {
  let redis: RedisService;
  let store: SessionStore;

  beforeAll(async () => {
    const config = loadConfig();
    redis = new RedisService({
      env: { ...config.env, REDIS_URL: `${config.env.REDIS_URL.replace(/\/\d*$/, "")}/${redisDb}` },
    });
    await redis.flushdb();
    store = new SessionStore(redis, config);
  });

  afterEach(() => vi.restoreAllMocks());

  afterAll(async () => {
    await redis.flushdb();
    await redis.quit();
  });

  /** Moves Date.now() (what the store and the script compare) forward by `ms`. */
  function later(ms: number): void {
    const now = Date.now() + ms;
    vi.spyOn(Date, "now").mockReturnValue(now);
  }

  return {
    get store() {
      return store;
    },
    get redis() {
      return redis;
    },
    later,
  };
}
