import { MAX_PAGE_SIZE } from "@shelfwise/shared";

import { setup } from "./swagger.fixture.js";
import { BEARER_AUTH } from "./swagger.js";
import { type Schema } from "./swagger-probe.fixture.js";

describe("Swagger docs · openapi contract", () => {
  const fixture = setup();
  const { resolve } = fixture;

  it("documents a request body from its shared Zod schema", () => {
    const body = fixture.document.paths["/probe/register"]!.post!.requestBody as {
      content: Record<string, { schema: Schema }>;
    };
    const schema = resolve(body.content["application/json"]!.schema);
    expect(Object.keys(schema.properties!).sort()).toEqual(["email", "name", "password"]);
    expect(schema.required!.sort()).toEqual(["email", "name", "password"]);
  });

  it("documents query parameters one by one, with their limits and defaults", () => {
    const params = fixture.document.paths["/probe/books"]!.get!.parameters as {
      name: string;
      in: string;
      required?: boolean;
      schema: Schema;
    }[];
    const byName = Object.fromEntries(params.map((p) => [p.name, p]));
    expect(byName.limit).toMatchObject({ in: "query", schema: { maximum: MAX_PAGE_SIZE } });
    expect(byName.sort!.schema.default).toBe("relevance");
    expect(byName.genre?.required ?? false).toBe(false);
  });

  it("documents the response schema and status", () => {
    const responses = fixture.document.paths["/probe/register"]!.post!.responses as Record<
      string,
      { content: Record<string, { schema: Schema }> }
    >;
    const schema = resolve(responses["201"]!.content["application/json"]!.schema);
    expect(Object.keys(schema.properties!).sort()).toEqual(["accessToken", "user"]);
  });

  it("offers bearer auth in Swagger UI, sent only on routes that ask for it", () => {
    expect(fixture.document.components!.securitySchemes![BEARER_AUTH]).toMatchObject({
      type: "http",
      scheme: "bearer",
      bearerFormat: "JWT",
    });
    expect(fixture.document.paths["/probe/me"]!.get!.security).toEqual([{ [BEARER_AUTH]: [] }]);
    expect(fixture.document.paths["/probe/books"]!.get!.security).toBeUndefined();
  });
});
