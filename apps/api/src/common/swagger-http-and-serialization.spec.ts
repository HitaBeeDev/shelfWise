import request from "supertest";

import { setup } from "./swagger.fixture.js";
import { user } from "./swagger-probe.fixture.js";

describe("Swagger docs · http and serialization", () => {
  const fixture = setup();

  it("serves Swagger UI at /docs and the document at /docs/json", async () => {
    const ui = await request(fixture.app.getHttpServer()).get("/docs").expect(200);
    expect(ui.text).toContain("swagger-ui");
    const json = await request(fixture.app.getHttpServer()).get("/docs/json").expect(200);
    expect(json.body).toEqual(JSON.parse(JSON.stringify(fixture.document)));
  });

  it("strips fields the response schema doesn't have", async () => {
    const res = await request(fixture.app.getHttpServer())
      .post("/probe/register")
      .send({ email: "ada@example.com", password: "correct horse", name: "Ada" })
      .expect(201);
    expect(res.body).toEqual({ accessToken: "token", user: { ...user, demo: false } });
  });
});
