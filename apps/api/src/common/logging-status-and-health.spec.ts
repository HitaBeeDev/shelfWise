import { API_PREFIX } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./logging.fixture.js";
import { REQUEST_ID_HEADER } from "./request-id.js";

describe("structured logging · status and health", () => {
  const fixture = setup();
  const { linesFor } = fixture;

  it("logs a 500 at error level with the stack, under the same request id as the body", async () => {
    const res = await request(fixture.app.getHttpServer()).get("/probe/fail").expect(500);
    const requestId = (res.body as { requestId: string }).requestId;
    const mine = linesFor(requestId);

    const filterLine = mine.find((l) => l.context === "Exceptions");
    expect(filterLine).toMatchObject({ level: 50, msg: "GET /probe/fail → 500" });
    expect(JSON.stringify(filterLine)).toContain("Error: boom");
    // pino-http's own line for the request ("request errored").
    expect(mine.find((l) => l.res !== undefined)).toMatchObject({
      level: 50,
      req: { method: "GET", path: "/probe/fail" },
      res: { statusCode: 500 },
    });
  });

  it("logs a 4xx as a warning", async () => {
    await request(fixture.app.getHttpServer()).get("/nowhere").set(REQUEST_ID_HEADER, "trace-404");
    expect(linesFor("trace-404").find((l) => l.msg === "request completed")).toMatchObject({
      level: 40,
    });
  });

  it("skips the platform's health checks", async () => {
    // The probe app has no such route: what matters is that nothing is logged for it.
    await request(fixture.app.getHttpServer())
      .get(`${API_PREFIX}/health`)
      .set(REQUEST_ID_HEADER, "trace-health");
    expect(linesFor("trace-health").filter((l) => l.msg === "request completed")).toEqual([]);
  });
});
