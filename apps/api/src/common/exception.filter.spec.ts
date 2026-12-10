import { APP_FILTER } from "@nestjs/core";
import request from "supertest";

import { AppModule } from "../app.module.js";
import { setup } from "./exception.filter.fixture.js";
import { AllExceptionsFilter } from "./exception.filter.js";
import { UUID } from "./exception-probe.fixture.js";

describe("AllExceptionsFilter · client errors", () => {
  const fixture = setup();
  const { expectContractError, get } = fixture;

  it("is registered globally by AppModule", () => {
    const providers = Reflect.getMetadata("providers", AppModule) as unknown[];
    expect(providers).toContainEqual({ provide: APP_FILTER, useClass: AllExceptionsFilter });
  });

  it("keeps the validation details and adds requestId", async () => {
    const res = await request(fixture.app.getHttpServer())
      .post("/probe/register")
      .send({ email: "nope" })
      .expect(400);
    expectContractError(res);
    expect(res.body).toMatchObject({
      statusCode: 400,
      error: "Bad Request",
      message: "Some fields need attention.",
      details: { fieldErrors: { email: ["Enter an email address like name@example.com."] } },
    });
    expect((res.body as { requestId: string }).requestId).toMatch(UUID);
  });

  it("shapes Nest's own exceptions, with or without a message", async () => {
    const missing = await get("/probe/missing").expect(404);
    expectContractError(missing);
    expect(missing.body).toMatchObject({ error: "Not Found", message: "No book with that slug." });
    expect(missing.body).not.toHaveProperty("details");

    const forbidden = await get("/probe/forbidden").expect(403);
    expectContractError(forbidden);
    expect(forbidden.body).toMatchObject({ error: "Forbidden", message: "Forbidden" });
  });

  it("shapes an unknown route", async () => {
    const res = await get("/nowhere").expect(404);
    expectContractError(res);
    expect(res.body).toMatchObject({ statusCode: 404, error: "Not Found" });
  });

  it("shapes malformed JSON and oversized bodies from the body parser", async () => {
    const malformed = await request(fixture.app.getHttpServer())
      .post("/probe/register")
      .set("content-type", "application/json")
      .send('{"email": ')
      .expect(400);
    expectContractError(malformed);

    const huge = await request(fixture.app.getHttpServer())
      .post("/probe/register")
      .send({ name: "x".repeat(200_000) })
      .expect(413);
    expectContractError(huge);
    expect(huge.body).toMatchObject({ error: "Payload Too Large" });
  });
});
