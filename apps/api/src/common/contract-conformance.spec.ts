import { API_PREFIX, contract, type EndpointDef, type EndpointName } from "@shelfwise/shared";
import { z } from "zod";

/*
 * Every implemented route matches its contract entry exactly: method, path, status and the
 * contract's response schema on `@ZodResponse`. Read from Nest's route metadata, so no
 * requests or fixtures are needed.
 */
import { implementedRoutes } from "./route-metadata.fixture.js";

const byRoute = new Map(
  (Object.entries(contract) as [EndpointName, EndpointDef][]).map(([name, def]) => [
    `${def.method} ${def.path}`,
    { name, def },
  ]),
);

const promisedStatus = (def: EndpointDef) =>
  def.response === null ? 204 : def.response === "redirect" ? 302 : (def.status ?? 200);

const jsonSchema = (schema: z.ZodType) =>
  JSON.stringify(z.toJSONSchema(schema, { io: "output", unrepresentable: "any" }));

describe("API routes vs the shared contract", () => {
  const routes = implementedRoutes();

  it("finds the routes (sanity: the metadata walk works)", () => {
    expect(routes.length).toBeGreaterThan(20);
    expect(routes.map((r) => r.where)).toContain("ProductsController.list");
  });

  it.each(routes.map((r) => [r.where, r] as const))("%s is its contract entry", (_, route) => {
    const entry = byRoute.get(`${route.method} ${route.path}`);
    expect(entry, `${route.method} ${API_PREFIX}${route.path} isn't in the contract`).toBeDefined();
    const { name, def } = entry!;

    expect(route.status, `${name}: status`).toBe(promisedStatus(def));

    if (def.response === null || def.response === "redirect" || def.response === "pdf") {
      expect(route.schema, `${name}: no body, so no @ZodResponse`).toBeUndefined();
    } else {
      expect(route.schema, `${name}: needs @ZodResponse with its contract schema`).toBeDefined();
      expect(jsonSchema(route.schema!), `${name}: response schema`).toBe(jsonSchema(def.response));
    }
  });

  it("implements each contract entry at most once", () => {
    const keys = routes.map((r) => `${r.method} ${r.path}`);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });
});
