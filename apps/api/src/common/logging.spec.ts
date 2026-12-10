import request from "supertest";

import { setup } from "./logging.fixture.js";
import { REQUEST_ID_HEADER } from "./request-id.js";

describe("structured logging · request privacy", () => {
  const fixture = setup();
  const { linesFor, lines } = fixture;

  it("writes one JSON object per line, request lines with method, path and status only", async () => {
    await request(fixture.app.getHttpServer())
      .get("/probe?q=ada%40example.com&page=2")
      .set(REQUEST_ID_HEADER, "trace-ok")
      .set("authorization", "Bearer secret-token")
      .set("cookie", "sw_refresh=refresh-secret")
      .set("user-agent", "Mozilla/5.0 (Ada's laptop)")
      .expect(200);

    const [completed] = linesFor("trace-ok");
    expect(completed).toMatchObject({
      level: 30,
      reqId: "trace-ok",
      req: { method: "GET", path: "/probe" },
      res: { statusCode: 200 },
      msg: "request completed",
    });
    expect(completed!.req).toEqual({ method: "GET", path: "/probe" });
  });

  it("never writes headers, cookies, IPs, user agents or the query string", async () => {
    await request(fixture.app.getHttpServer())
      .get("/probe?q=ada%40example.com")
      .set("authorization", "Bearer secret-token")
      .set("cookie", "sw_refresh=refresh-secret")
      .set("user-agent", "Mozilla/5.0 (Ada's laptop)")
      .expect(200);
    const text = JSON.stringify(lines);
    for (const leak of [
      "secret-token",
      "refresh-secret",
      "Ada's laptop",
      "ada%40",
      "127.0.0.1",
      "::1",
    ]) {
      expect(text).not.toContain(leak);
    }
  });

  it("puts the request id on the code's own lines and redacts personal fields", async () => {
    await request(fixture.app.getHttpServer())
      .post("/probe/signup")
      .set(REQUEST_ID_HEADER, "trace-signup")
      .send({ email: "ada@example.com", password: "correct horse" })
      .expect(201);

    const own = linesFor("trace-signup").find((l) => l.context === "Probe");
    expect(own).toMatchObject({
      email: "[redacted]",
      user: { password: "[redacted]", plan: "free" },
    });
    const text = JSON.stringify(lines);
    expect(text).not.toContain("ada@example.com");
    expect(text).not.toContain("correct horse");
  });
});
