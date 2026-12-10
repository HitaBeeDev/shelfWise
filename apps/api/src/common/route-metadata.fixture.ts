import { HttpStatus, RequestMethod } from "@nestjs/common";
import { HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants.js";
import { type EndpointDef } from "@shelfwise/shared";
import { z } from "zod";

import { AppModule } from "../app.module.js";

const ZOD_SERIALIZER_DTO = "ZOD_SERIALIZER_DTO_OPTIONS";
type Ctor = abstract new (...args: never[]) => unknown;
type ModuleRef = Ctor | { module: Ctor; imports?: ModuleRef[] } | Promise<unknown> | undefined;

/** Includes dynamic imports. */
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

export function implementedRoutes(): Implemented[] {
  return [...new Set(controllers(AppModule))].flatMap((controller) => {
    const base = Reflect.getMetadata(PATH_METADATA, controller) as string | undefined;
    const proto = (controller as unknown as { prototype: Record<string, unknown> }).prototype;
    return Object.getOwnPropertyNames(proto).flatMap((key) => {
      // Descriptors, not `proto[key]`: reading a getter would run it without an instance.
      const handler = Object.getOwnPropertyDescriptor(proto, key)?.value as unknown;
      if (key === "constructor" || typeof handler !== "function") return [];
      const path = Reflect.getMetadata(PATH_METADATA, handler) as string | undefined;
      if (path === undefined) return [];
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
