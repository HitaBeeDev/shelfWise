import { APP_PIPE } from "@nestjs/core";
import { checkoutInputSchema, contract, registerInputSchema } from "@shelfwise/shared";
import request from "supertest";

import { AppModule } from "../app.module.js";
import { CheckoutBody, detailsOf, RegisterBody, setup } from "./validation.fixture.js";
import { ValidationPipe } from "./validation.js";

describe("request validation · contract and request parsing", () => {
  const fixture = setup();

  it("is registered globally by AppModule", () => {
    const providers = Reflect.getMetadata("providers", AppModule) as unknown[];
    expect(providers).toContainEqual({ provide: APP_PIPE, useClass: ValidationPipe });
  });

  it("uses the contract's schema itself, the one the web form runs", () => {
    expect(RegisterBody.schema).toBe(registerInputSchema);
    expect(RegisterBody.schema).toBe(contract["auth.register"].body);
    expect(CheckoutBody.schema).toBe(checkoutInputSchema);
  });

  it("hands the handler the parsed body (trimmed, lowercased)", async () => {
    const res = await request(fixture.app.getHttpServer())
      .post("/probe/register")
      .send({ email: "  Ada@Example.COM ", password: "correct horse", name: "  Ada  " })
      .expect(201);
    expect(res.body).toEqual({ email: "ada@example.com", password: "correct horse", name: "Ada" });
  });

  it("coerces the query string and applies defaults; plain params pass through", async () => {
    const res = await request(fixture.app.getHttpServer())
      .get("/probe/books/dune?page=2&inStock=false&priceMaxCents=1500")
      .expect(200);
    expect(res.body).toEqual({
      slug: "dune",
      query: { page: 2, limit: 24, inStock: false, priceMaxCents: 1500, sort: "relevance" },
    });
  });

  it("rejects a query over the page-size limit", async () => {
    const res = await request(fixture.app.getHttpServer())
      .get("/probe/books/dune?limit=500")
      .expect(400);
    expect(detailsOf(res).fieldErrors).toEqual({ limit: ["Must be at most 100."] });
  });
});
