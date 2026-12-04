import { afterEach, describe, expect, it, vi } from "vitest";

const call = async (file: string) => {
  const { GET } = await import("./route");
  return GET(new Request(`http://localhost/api/covers/${file}`), {
    params: Promise.resolve({ file }),
  });
};

describe("GET /api/covers/[file]", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("serves the Open Library cover, cached for a year", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response("jpeg", { headers: { "content-type": "image/jpeg" } }));
    vi.stubGlobal("fetch", fetch);
    const res = await call("15138983-L.jpg");
    expect(fetch.mock.calls[0]?.[0]).toBe("https://covers.openlibrary.org/b/id/15138983-L.jpg");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("immutable");
    expect(await res.text()).toBe("jpeg");
  });

  it("refuses anything that isn't a cover id and size", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await call("../secret")).status).toBe(404);
    expect((await call("15138983-XL.jpg")).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("after a timeout, answers 503 at once without asking Open Library again", async () => {
    const fetch = vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError"));
    vi.stubGlobal("fetch", fetch);
    expect((await call("1-L.jpg")).status).toBe(503);
    expect((await call("2-L.jpg")).status).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
