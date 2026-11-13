import { judgePolicy, parseEvictionPolicy } from "./eviction-policy.js";

describe("eviction policy", () => {
  it("reads maxmemory_policy from INFO memory", () => {
    const info =
      "# Memory\r\nused_memory:1032\r\nmaxmemory_policy:allkeys-lru\r\nmem_fragmentation_ratio:1.2\r\n";
    expect(parseEvictionPolicy(info)).toBe("allkeys-lru");
    expect(parseEvictionPolicy("# Memory\r\nused_memory:1032\r\n")).toBeNull();
  });

  it("★ accepts only noeviction for queue data", () => {
    expect(judgePolicy("noeviction")).toEqual({ ok: true, policy: "noeviction" });
    for (const policy of ["allkeys-lru", "volatile-lru", "allkeys-random", "volatile-ttl"]) {
      const verdict = judgePolicy(policy);
      expect(verdict.ok).toBe(false);
      expect(!verdict.ok && verdict.message).toMatch(/may delete queue jobs/);
    }
    const unknown = judgePolicy(null);
    expect(!unknown.ok && unknown.message).toMatch(/check it is noeviction/);
  });
});
