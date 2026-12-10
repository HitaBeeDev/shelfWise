import { setup } from "./exception.filter.fixture.js";
import { UUID } from "./exception-probe.fixture.js";
import { REQUEST_ID_HEADER } from "./request-id.js";

describe("AllExceptionsFilter · server errors and request id", () => {
  const fixture = setup();
  const { get, expectContractError } = fixture;

  it("answers a bug with a bare 500 and logs the cause with the same requestId", async () => {
    const res = await get("/probe/crash").expect(500);
    expectContractError(res);
    expect(res.body).toMatchObject({
      statusCode: 500,
      error: "Internal Server Error",
      message: "Something went wrong on our side. Please try again.",
    });
    expect(JSON.stringify(res.body)).not.toContain("relation");
    const requestId = (res.body as { requestId: string }).requestId;
    expect(fixture.logged).toHaveLength(1);
    expect(fixture.logged[0]).toContain(`[req ${requestId}] GET /probe/crash → 500`);
    expect(fixture.logged[0]).toContain('relation "User" does not exist');
  });

  it("hides the message of a 5xx thrown on purpose, but logs it", async () => {
    const res = await get("/probe/unavailable").expect(503);
    expectContractError(res);
    expect(res.body).toMatchObject({ error: "Service Unavailable" });
    expect(JSON.stringify(res.body)).not.toContain("db.internal");
    expect(fixture.logged[0]).toContain("db.internal");
  });

  it("answers a response that breaks its own schema as a 500, not the broken data", async () => {
    const res = await get("/probe/bad-response").expect(500);
    expectContractError(res);
    expect(res.body).not.toHaveProperty("id");
  });

  it("reuses a safe x-request-id from the caller and replaces an unsafe one", async () => {
    const reused = await get("/probe/missing").set(REQUEST_ID_HEADER, "web-7f3a.1").expect(404);
    expect(reused.body).toMatchObject({ requestId: "web-7f3a.1" });
    expect(reused.headers[REQUEST_ID_HEADER]).toBe("web-7f3a.1");

    const unsafe = await get("/probe/missing").set(REQUEST_ID_HEADER, "x".repeat(500)).expect(404);
    expect((unsafe.body as { requestId: string }).requestId).toMatch(UUID);
  });
});
