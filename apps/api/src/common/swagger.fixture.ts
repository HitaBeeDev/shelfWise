import { INestApplication } from "@nestjs/common";
import { APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { type OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import { ZodSerializerInterceptor } from "nestjs-zod";
import type { App } from "supertest/types.js";

import { setupSwagger } from "./swagger.js";
import { ProbeController, type Schema } from "./swagger-probe.fixture.js";
import { ValidationPipe } from "./validation.js";

export function setup() {
  let app: INestApplication<App>;
  let document: OpenAPIObject;

  /** Follows a `#/components/schemas/…` ref to the schema it names. */
  const resolve = (schema: Schema): Schema =>
    schema.$ref ? (document.components!.schemas![schema.$ref.split("/").pop()!] as Schema) : schema;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [
        { provide: APP_PIPE, useClass: ValidationPipe },
        { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    document = setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  return {
    get document() {
      return document;
    },
    resolve,
    get app() {
      return app;
    },
  };
}
