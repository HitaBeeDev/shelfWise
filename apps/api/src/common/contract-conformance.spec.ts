import { HttpStatus, RequestMethod } from "@nestjs/common";
import { HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants.js";
import { API_PREFIX, contract, type EndpointDef, type EndpointName } from "@shelfwise/shared";
import { z } from "zod";

import { AppModule } from "../app.module.js";

/*
 * ★ Every route the API implements is its contract entry, exactly (CHECKLIST 18: shapes
 * are fixed in packages/shared, both sides): same method and path, the status the
 * contract promises, and the contract's own response schema on `@ZodResponse` (which
 * validates every response on the way out). The website parses with the same schemas, so
 * a route that passes here can't hand it a shape it doesn't expect.
 *
 * Read from Nest's route metadata, so no request is made and no fixture is needed.
 */

const ZOD_SERIALIZER_DTO = "ZOD_SERIALIZER_DTO_OPTIONS";
type Ctor = abstract new (...args: never[]) => unknown;
type ModuleRef = Ctor | { module: Ctor; imports?: ModuleRef[] } | Promise<unknown> | undefined;

/** Every controller reachable from AppModule (static and dynamic imports). */
function controllers(root: ModuleRef, seen = new Set<unknown>()): Ctor[] {
  if (!root || root instanceof Promise || seen.has(root)) return [];
  seen.add(root);
  const module = typeof root === "function" ? root : root.module;
  const extra = typeof root === "function" ? [] : (root.imports ?? []);
  const own = (Reflect.getMetadata("controllers", module) as Ctor[] | undefined) ?? [];
  const imports = [
    ...((Reflect.getMetadata("imports", module) as ModuleRef[] | undefined) ?? []),
    ...extra,
  ];
  return [...own, ...imports.flatMap((m) => controllers(m, seen))];
}

const METHODS: Partial<Record<RequestMethod, EndpointDef["method"]>> = {
  [RequestMethod.GET]: "GET",
  [RequestMethod.POST]: "POST",
  [RequestMethod.PATCH]: "PATCH",
  [RequestMethod.DELETE]: "DELETE",
};

const join = (...parts: (string | undefined)[]) =>
  `/${parts
    .flatMap((p) => (p ?? "").split("/"))
    .filter(Boolean)
    .join("/")}`;

interface Implemented {
  where: string;
  method: EndpointDef["method"] | undefined;
  path: string;
  status: number;
  schema: z.ZodType | undefined;
}

function implementedRoutes(): Implemented[] {
  return [...new Set(controllers(AppModule))].flatMap((controller) => {
    const base = Reflect.getMetadata(PATH_METADATA, controller) as string | undefined;
    const proto = (controller as unknown as { prototype: Record<string, unknown> }).prototype;
    return Object.getOwnPropertyNames(proto).flatMap((key) => {
      // Descriptors, not `proto[key]`: reading a getter would run it without an instance.
      const handler = Object.getOwnPropertyDescriptor(proto, key)?.value as unknown;
      if (key === "constructor" || typeof handler !== "function") return [];
      const path = Reflect.getMetadata(PATH_METADATA, handler) as string | undefined;
      if (path === undefined) return []; // not a route
      const requestMethod = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod;
      const method = METHODS[requestMethod];
      const code = Reflect.getMetadata(HTTP_CODE_METADATA, handler) as number | undefined;
      const dto = Reflect.getMetadata(ZOD_SERIALIZER_DTO, handler) as
        { schema: z.ZodType } | undefined;
      return [
        {
          where: `${controller.name}.${key}`,
          method,
          path: join(base, path),
          // Nest's defaults: 201 for POST, 200 otherwise.
          status: code ?? (method === "POST" ? HttpStatus.CREATED : HttpStatus.OK),
          schema: dto?.schema,
        },
      ];
    });
  });
}

const byRoute = new Map(
  (Object.entries(contract) as [EndpointName, EndpointDef][]).map(([name, def]) => [
    `${def.method} ${def.path}`,
    { name, def },
  ]),
);

/** What the contract promises: 204 without a body, else its status (default 200). */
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
