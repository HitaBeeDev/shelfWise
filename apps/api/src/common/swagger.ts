import type { INestApplication } from "@nestjs/common";
import { ApiOperation, DocumentBuilder, type OpenAPIObject, SwaggerModule } from "@nestjs/swagger";
import { cleanupOpenApiDoc } from "nestjs-zod";

/** Outside the API prefix: it's a page, not an API route. */
export const DOCS_PATH = "docs";

/**
 * Routes that need an access token reference this, so a token pasted under "Authorize" is
 * sent on exactly those requests.
 */
export const BEARER_AUTH = "access-token";

/**
 * Pins the operation id a route had before its controller was split, so the published
 * docs keep their ids. `summary: undefined` stops ApiOperation adding an empty summary.
 */
export const OperationId = (operationId: string) =>
  ApiOperation({ operationId, summary: undefined });

/**
 * Built from the controllers' Zod DTOs, so the docs describe what validation enforces.
 */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle("Shelfwise API")
    .setDescription(
      "REST API of the Shelfwise bookshop. Every non-2xx response has the body " +
        "`{ statusCode, error, message, details?, requestId }`; a 400 from validation puts " +
        "`{ fieldErrors, formErrors? }` in `details`, keyed by dot path into the input.",
    )
    .setVersion("1")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Access token from `POST /api/v1/auth/login` (the `accessToken` field).",
      },
      BEARER_AUTH,
    )
    .build();
  // Required with nestjs-zod to turn its DTO metadata into valid OpenAPI.
  return cleanupOpenApiDoc(SwaggerModule.createDocument(app, config));
}

export function setupSwagger(app: INestApplication): OpenAPIObject {
  const document = buildOpenApiDocument(app);
  SwaggerModule.setup(DOCS_PATH, app, document, {
    jsonDocumentUrl: `${DOCS_PATH}/json`,
    customSiteTitle: "Shelfwise API docs",
    swaggerOptions: { persistAuthorization: true },
  });
  return document;
}
