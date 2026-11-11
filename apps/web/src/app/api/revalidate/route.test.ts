import { revalidateTag } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));

const SECRET = "test-secret-that-is-long-enough-123";

function post(body: unknown, auth: string | null = `Bearer ${SECRET}`) {
  return POST(
    new Request("http://localhost/api/revalidate", {
      method: "POST",
      headers: { "content-type": "application/json", ...(auth && { authorization: auth }) },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/revalidate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("REVALIDATE_SECRET", SECRET);
  });
  afterEach(() => vi.unstubAllEnvs());

  it("expires each known tag once", async () => {
    const res = await post({ tags: ["books", "book:dune-paperback", "books", "work:0190-a"] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      revalidated: ["books", "book:dune-paperback", "work:0190-a"],
    });
    expect(vi.mocked(revalidateTag).mock.calls).toEqual([
      ["books", { expire: 0 }],
      ["book:dune-paperback", { expire: 0 }],
      ["work:0190-a", { expire: 0 }],
    ]);
  });

  it.each([null, "Bearer wrong", SECRET])("401s for authorization %s", async (auth) => {
    expect((await post({ tags: ["books"] }, auth)).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it.each([{ tags: [] }, { tags: ["../etc"] }, { tags: ["Book:X"] }, "not json"])(
    "400s for %j",
    async (body) => {
      expect((await post(body)).status).toBe(400);
      expect(revalidateTag).not.toHaveBeenCalled();
    },
  );

  it("refuses everything when no secret is configured", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");
    expect((await post({ tags: ["books"] }, "Bearer ")).status).toBe(503);
  });
});
