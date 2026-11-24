import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

const call = (number: string, token?: string) =>
  GET(new Request(`http://shop.test/invoice/${number}${token ? `?token=${token}` : ""}`), {
    params: Promise.resolve({ number }),
  });

describe("GET /invoice/[number]", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("passes the signed token to the API and streams the PDF back", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("%PDF-1.4", {
        headers: { "content-disposition": 'attachment; filename="Rechnung-RE-2026-000042.pdf"' },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await call("SW-2026-000042", "abc123");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain("RE-2026-000042");
    expect(await res.text()).toBe("%PDF-1.4");
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(
      /\/api\/v1\/orders\/SW-2026-000042\/invoice\?token=abc123$/,
    );
  });

  it("never asks the API without a token or for a malformed number", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await call("SW-2026-000042")).status).toBe(404);
    expect((await call("../../admin", "x")).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says when the order isn't paid yet", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 409 })));
    const res = await call("SW-2026-000042", "abc");
    expect(res.status).toBe(409);
    expect(await res.text()).toContain("once the payment has gone through");
  });
});
