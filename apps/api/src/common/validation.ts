import { BadRequestException, HttpStatus, type PipeTransform, type Type } from "@nestjs/common";
import {
  type Contract,
  contract,
  type EndpointName,
  plainErrorMessages,
  type ValidationErrorDetails,
} from "@shelfwise/shared";
import { createZodDto, createZodValidationPipe } from "nestjs-zod";
import { z } from "zod";

/*
 * Request validation (CHECKLIST 9). Every body and query is parsed by the schema from
 * `@shelfwise/shared` that the web form already ran, through a DTO made from the
 * contract entry, so the browser and the server can't disagree on what is valid.
 */

// The same plain-English messages the browser shows, so a field reads the same whether
// the form or the API caught it. Messages written on a schema still win, and so do the
// env schema's own (src/config/env.ts).
z.config({ customError: plainErrorMessages });

/**
 * A ZodError as the contract's `details` of a 400: issues grouped by dot path into the
 * input (`shippingAddress.postalCode`, `items.0.quantity`), which is the path React Hook
 * Form uses, so `applyServerErrors` puts each message under its field. Issues about the
 * input as a whole (empty path) go in `formErrors`.
 */
export function validationErrorDetails(error: z.ZodError): ValidationErrorDetails {
  const fieldErrors: Record<string, string[]> = {};
  const formErrors: string[] = [];
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".");
    if (path === "") formErrors.push(issue.message);
    else (fieldErrors[path] ??= []).push(issue.message);
  }
  return formErrors.length > 0 ? { fieldErrors, formErrors } : { fieldErrors };
}

/**
 * 400 with the contract's error body. The global exception filter (next item) adds
 * `requestId`; the rest of the shape is final here.
 */
export class RequestValidationException extends BadRequestException {
  constructor(readonly zodError: z.ZodError) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: "Bad Request",
      message: "Some fields need attention.",
      details: validationErrorDetails(zodError),
    });
  }
}

/**
 * Registered globally (APP_PIPE in AppModule). Validates every `@Body()` / `@Query()` /
 * `@Param()` typed with a Zod DTO and hands the handler the parsed value (trimmed,
 * coerced, defaults applied). Parameters without a DTO (`@Param("slug") slug: string`)
 * pass through untouched.
 */
export const ValidationPipe: Type<PipeTransform> = createZodValidationPipe({
  // Only a ZodError is a client mistake; anything else thrown while parsing (a bug in a
  // transform) stays a 500.
  createValidationException: (error) =>
    error instanceof z.ZodError
      ? new RequestValidationException(error)
      : error instanceof Error
        ? error
        : new Error(String(error)),
});

type WithBody = {
  [N in EndpointName]: Contract[N] extends { body: z.ZodType } ? N : never;
}[EndpointName];
type WithQuery = {
  [N in EndpointName]: Contract[N] extends { query: z.ZodType } ? N : never;
}[EndpointName];
type BodySchema<N extends WithBody> = Contract[N] extends { body: infer S extends z.ZodType }
  ? S
  : never;
type QuerySchema<N extends WithQuery> = Contract[N] extends { query: infer S extends z.ZodType }
  ? S
  : never;

/**
 * DTO for an endpoint's request body, straight from the contract:
 * `class RegisterBody extends BodyDto("auth.register") {}`. Only endpoints that declare a
 * body are accepted, so a handler can't validate against the wrong schema.
 */
export function BodyDto<N extends WithBody>(name: N) {
  return createZodDto((contract[name] as { body: z.ZodType }).body as BodySchema<N>);
}

/** DTO for an endpoint's query string: `class BookListQuery extends QueryDto("books.list") {}`. */
export function QueryDto<N extends WithQuery>(name: N) {
  return createZodDto((contract[name] as { query: z.ZodType }).query as QuerySchema<N>);
}

type WithResponse = {
  [N in EndpointName]: Contract[N]["response"] extends z.ZodType ? N : never;
}[EndpointName];
type ResponseSchema<N extends WithResponse> = Contract[N]["response"] extends infer S extends
  z.ZodType
  ? S
  : never;

/**
 * DTO for an endpoint's success body, for `@ZodResponse({ type: BookDetail })`: the
 * handler's return type is checked against it, the response is parsed through it (unknown
 * fields like `passwordHash` are stripped by ZodSerializerInterceptor), and Swagger shows it.
 */
export function ResponseDto<N extends WithResponse>(name: N) {
  return createZodDto((contract[name] as { response: z.ZodType }).response as ResponseSchema<N>);
}
